import os
import pandas as pd
import numpy as np
import yfinance as yf
from datetime import datetime, timedelta
from typing import Dict, Optional

# Supported tickers
TICKERS = ["AAPL", "TSLA", "NVDA", "MSFT", "AMZN", "RELIANCE.NS", "TCS.NS", "INFY.NS"]
Sector_Map = {
    "AAPL": "Technology",
    "TSLA": "Consumer Cyclical",
    "NVDA": "Technology",
    "MSFT": "Technology",
    "AMZN": "Consumer Cyclical",
    "RELIANCE.NS": "Energy",
    "TCS.NS": "Technology",
    "INFY.NS": "Technology"
}

class MarketDataService:
    def __init__(self):
        self._cache: Dict[str, pd.DataFrame] = {}
        self._last_update: Dict[str, datetime] = {}
        self.cache_expiry = timedelta(hours=4)  # Cache for 4 hours
        
    def get_ticker_data(self, ticker: str, days: int = 365) -> pd.DataFrame:
        """Fetch historical data and engineer features"""
        if ticker not in TICKERS:
            raise ValueError(f"Ticker {ticker} is not supported by WealthGuard.")
            
        now = datetime.now()
        # Check cache
        if ticker in self._cache and ticker in self._last_update:
            if now - self._last_update[ticker] < self.cache_expiry:
                return self._cache[ticker]
                
        # Fetch fresh data
        start_date = (now - timedelta(days=days + 100)).strftime("%Y-%m-%d")  # Fetch extra days for moving averages
        end_date = now.strftime("%Y-%m-%d")
        
        try:
            print(f"Fetching yfinance data for {ticker} from {start_date} to {end_date}")
            df = yf.download(ticker, start=start_date, end=end_date)
            if df.empty:
                raise Exception("Empty dataframe returned by yfinance")
                
            df = df.reset_index()
            # Clean columns (flatten MultiIndex if present)
            if isinstance(df.columns, pd.MultiIndex):
                df.columns = [c[0] if c[1] == '' else c[0] for c in df.columns]
                
            df = df.rename(columns={
                'Date': 'date', 'Open': 'open', 'High': 'high',
                'Low': 'low', 'Close': 'close', 'Adj Close': 'adj_close', 'Volume': 'volume'
            })
            df.columns = [c.lower() for c in df.columns]
            df = df.sort_values('date').reset_index(drop=True)
            
            # Engineer features
            df = self._engineer_features(df)
            
            # Filter to requested length
            filter_date = now - timedelta(days=days)
            df = df[df['date'] >= pd.to_datetime(filter_date)].reset_index(drop=True)
            
            # Store in cache
            self._cache[ticker] = df
            self._last_update[ticker] = now
            return df
            
        except Exception as e:
            print(f"Error fetching data for {ticker}: {e}. Generating synthetic backup data...")
            # If API fails or offline, generate synthetic trading data
            df = self._generate_synthetic_stock_data(ticker, days + 100)
            df = self._engineer_features(df)
            filter_date = now - timedelta(days=days)
            df = df[df['date'] >= pd.to_datetime(filter_date)].reset_index(drop=True)
            
            self._cache[ticker] = df
            self._last_update[ticker] = now
            return df

    def _engineer_features(self, group: pd.DataFrame) -> pd.DataFrame:
        """Matches feature engineering in train_pipeline.py"""
        group = group.copy()
        
        group['daily_return'] = group['close'].pct_change()
        group['rolling_volatility'] = group['daily_return'].rolling(window=21).std()
        group['sma_20'] = group['close'].rolling(window=20).mean()
        group['sma_50'] = group['close'].rolling(window=50).mean()
        group['momentum'] = group['close'] / group['close'].shift(10) - 1.0
        
        group['volume_ma'] = group['volume'].rolling(window=20).mean()
        group['volume_spike'] = group['volume'] / (group['volume_ma'] + 1e-8)
        
        # RSI
        delta = group['close'].diff()
        gain = (delta.where(delta > 0, 0)).rolling(window=14).mean()
        loss = (-delta.where(delta < 0, 0)).rolling(window=14).mean()
        rs = gain / (loss + 1e-8)
        group['rsi'] = 100 - (100 / (1 + rs))
        
        # MACD
        ema_12 = group['close'].ewm(span=12, adjust=False).mean()
        ema_26 = group['close'].ewm(span=26, adjust=False).mean()
        group['macd_line'] = ema_12 - ema_26
        group['macd_signal'] = group['macd_line'].ewm(span=9, adjust=False).mean()
        
        # Bollinger Bands
        group['bb_mid'] = group['close'].rolling(window=20).mean()
        group['bb_std'] = group['close'].rolling(window=20).std()
        group['bb_upper'] = group['bb_mid'] + (group['bb_std'] * 2)
        group['bb_lower'] = group['bb_mid'] - (group['bb_std'] * 2)
        group['bb_width'] = (group['bb_upper'] - group['bb_lower']) / (group['bb_mid'] + 1e-8)
        
        # Clean rolling calculations
        cols_to_fill = [
            'daily_return', 'rolling_volatility', 'sma_20', 'sma_50', 
            'momentum', 'volume_spike', 'rsi', 'macd_line', 'macd_signal', 'bb_width'
        ]
        group[cols_to_fill] = group[cols_to_fill].ffill().bfill().fillna(0)
        return group

    def _generate_synthetic_stock_data(self, ticker: str, days: int) -> pd.DataFrame:
        """Create realistic price paths using Geometric Brownian Motion"""
        np.random.seed(hash(ticker) % 1000000)
        
        # Seed values based on tickers
        price_seeds = {
            "AAPL": 175.0, "TSLA": 180.0, "NVDA": 900.0, "MSFT": 420.0,
            "AMZN": 180.0, "RELIANCE.NS": 2800.0, "TCS.NS": 3800.0, "INFY.NS": 1400.0
        }
        
        mu = 0.0005  # Average daily return (~12% annual return)
        sigma = 0.015  # Daily volatility (~24% annual volatility)
        
        price = price_seeds.get(ticker, 100.0)
        prices = [price]
        
        dates = [datetime.now() - timedelta(days=days - i) for i in range(days)]
        
        for _ in range(1, days):
            # Geometric Brownian Motion step
            ret = np.random.normal(mu, sigma)
            # Inject occasional random jump (anomaly)
            if np.random.rand() < 0.01:
                # 1% chance of anomaly jump
                jump = np.random.choice([-0.08, -0.15, 0.06, 0.12])
                ret += jump
            price *= np.exp(ret)
            prices.append(price)
            
        volumes = np.random.lognormal(14.0, 0.5, size=days)
        # Occasionally spike volume
        for i in range(days):
            if np.random.rand() < 0.02:
                volumes[i] *= np.random.uniform(5, 15)
                
        df = pd.DataFrame({
            "date": dates,
            "close": prices,
            "open": [p * np.random.uniform(0.99, 1.01) for p in prices],
            "high": [p * np.random.uniform(1.00, 1.02) for p in prices],
            "low": [p * np.random.uniform(0.98, 1.00) for p in prices],
            "volume": volumes.astype(int)
        })
        return df

market_data_service = MarketDataService()
