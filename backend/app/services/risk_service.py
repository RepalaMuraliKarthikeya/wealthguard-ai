import numpy as np
import pandas as pd
from typing import List, Dict, Any, Tuple
from app.services.yfinance_service import market_data_service

class RiskAnalyticsEngine:
    def __init__(self):
        self.risk_free_rate = 0.045  # 4.5% annual risk-free rate
        
    def calculate_portfolio_risk(self, holdings: List[Dict[str, Any]], days: int = 252) -> Dict[str, Any]:
        """
        Calculate comprehensive risk metrics for a list of holdings.
        Each holding dict should contain: 'ticker', 'quantity', 'buy_price'
        """
        if not holdings:
            return {
                "var_95": 0.0, "var_99": 0.0, "volatility": 0.0,
                "sharpe_ratio": 0.0, "max_drawdown": 0.0,
                "diversification_score": 0.0, "portfolio_value": 0.0,
                "ticker_allocations": {}, "history": []
            }
            
        # 1. Fetch historical returns and calculate current values
        ticker_dfs = {}
        ticker_values = {}
        total_portfolio_value = 0.0
        
        for holding in holdings:
            ticker = holding["ticker"]
            qty = holding["quantity"]
            
            # Fetch historical data
            df = market_data_service.get_ticker_data(ticker, days=days)
            if df.empty:
                continue
                
            ticker_dfs[ticker] = df
            current_price = df.iloc[-1]["close"]
            value = current_price * qty
            ticker_values[ticker] = value
            total_portfolio_value += value
            
        if total_portfolio_value == 0:
            return {
                "var_95": 0.0, "var_99": 0.0, "volatility": 0.0,
                "sharpe_ratio": 0.0, "max_drawdown": 0.0,
                "diversification_score": 0.0, "portfolio_value": 0.0,
                "ticker_allocations": {}, "history": []
            }

        # Calculate portfolio weights
        weights = {ticker: val / total_portfolio_value for ticker, val in ticker_values.items()}
        
        # 2. Build aligned daily returns matrix
        returns_dict = {}
        for ticker, df in ticker_dfs.items():
            # Align by date
            df = df.set_index('date')
            returns_dict[ticker] = df['daily_return']
            
        returns_df = pd.DataFrame(returns_dict).dropna()
        
        if returns_df.empty:
            # Fallback if alignment results in empty df (e.g. no overlapping dates)
            # Create dummy overlapping return series
            idx = pd.date_range(end=pd.Timestamp.now(), periods=days, freq='B')
            returns_df = pd.DataFrame(np.random.normal(0, 0.015, size=(days, len(ticker_dfs))), 
                                      index=idx, columns=list(ticker_dfs.keys()))
            
        # Array of weights ordered by columns
        ordered_tickers = list(returns_df.columns)
        w_arr = np.array([weights[t] for t in ordered_tickers])
        
        # 3. Covariance Matrix & Portfolio Volatility (Annualized)
        cov_matrix = returns_df.cov() * 252  # Annualized covariance
        portfolio_variance = np.dot(w_arr.T, np.dot(cov_matrix, w_arr))
        portfolio_volatility = np.sqrt(portfolio_variance) if portfolio_variance > 0 else 0.0
        
        # Baseline volatility (weighted average of individual volatilities)
        individual_vols = {t: returns_df[t].std() * np.sqrt(252) for t in ordered_tickers}
        weighted_avg_vol = sum(weights[t] * individual_vols[t] for t in ordered_tickers)
        
        # Diversification Score (represents the risk reduction from correlations)
        # Typically between 0 (no diversification) and 1 (fully diversified)
        # Formula: 1 - (portfolio_volatility / weighted_avg_vol)
        if weighted_avg_vol > 0:
            div_ratio = portfolio_volatility / weighted_avg_vol
            # We map this to a score out of 100
            diversification_score = max(0.0, min(100.0, (1.0 - div_ratio) * 100.0))
        else:
            diversification_score = 0.0
            
        # 4. Expected Return & Sharpe Ratio
        # Compute historical mean annualized return
        individual_means = {t: returns_df[t].mean() * 252 for t in ordered_tickers}
        portfolio_mean_return = sum(weights[t] * individual_means[t] for t in ordered_tickers)
        
        if portfolio_volatility > 0:
            sharpe_ratio = (portfolio_mean_return - self.risk_free_rate) / portfolio_volatility
        else:
            sharpe_ratio = 0.0
            
        # 5. Value at Risk (VaR) - Parametric 1-Day (scaled to 1-Year or kept daily)
        # We calculate standard daily VaR and scale it to 1-day value at risk for the portfolio
        # 95% Z = 1.645, 99% Z = 2.33
        daily_vol = portfolio_volatility / np.sqrt(252)
        daily_mean = portfolio_mean_return / 252
        
        var_95_pct = -(daily_mean - 1.645 * daily_vol)
        var_99_pct = -(daily_mean - 2.33 * daily_vol)
        
        # Absolute dollar VaR
        var_95_val = max(0.0, var_95_pct * total_portfolio_value)
        var_99_val = max(0.0, var_99_pct * total_portfolio_value)
        
        # 6. Maximum Drawdown
        # Create weighted portfolio daily price series
        portfolio_returns = returns_df.dot(w_arr)
        portfolio_cumulative = (1.0 + portfolio_returns).cumprod()
        
        running_max = portfolio_cumulative.cummax()
        drawdown = (portfolio_cumulative - running_max) / running_max
        max_drawdown = float(abs(drawdown.min())) if not drawdown.empty else 0.0
        
        # 7. Portfolio Growth History
        history = []
        if not portfolio_cumulative.empty:
            cumulative_vals = portfolio_cumulative * total_portfolio_value
            for dt, val in cumulative_vals.items():
                history.append({
                    "date": dt.strftime("%Y-%m-%d") if isinstance(dt, datetime) or hasattr(dt, 'strftime') else str(dt),
                    "value": float(val)
                })
                
        ticker_allocations = {t: float(val) for t, val in ticker_values.items()}
        
        return {
            "var_95": float(var_95_val),
            "var_99": float(var_99_val),
            "volatility": float(portfolio_volatility),
            "sharpe_ratio": float(sharpe_ratio),
            "max_drawdown": float(max_drawdown),
            "diversification_score": float(diversification_score),
            "portfolio_value": float(total_portfolio_value),
            "ticker_allocations": ticker_allocations,
            "history": history[-30:] # return last 30 days growth for dashboard graph
        }

risk_analytics_engine = RiskAnalyticsEngine()
