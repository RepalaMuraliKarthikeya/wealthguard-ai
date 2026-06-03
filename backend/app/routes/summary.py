from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import User, Anomaly, Alert
from app.routes.auth import get_current_user
from app.routes.portfolio import get_or_create_portfolio
from app.services.risk_service import risk_analytics_engine
from app.services.yfinance_service import market_data_service
from typing import Dict, Any

router = APIRouter(prefix="/dashboard", tags=["dashboard"])

@router.get("/summary")
def get_dashboard_summary(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get a compiled snapshot of all dashboard requirements in a single high-speed call:
    - Portfolio aggregate values & allocation
    - Calculated risk metrics (Sharpe, Volatility, VaR 95/99, Diversification)
    - Active anomaly flags for held assets
    - Unread alert count and recent alerts feed
    - Dynamic AI-generated market & risk summary
    """
    portfolio = get_or_create_portfolio(current_user.id, db)
    holdings = [{"ticker": h.ticker, "quantity": h.quantity, "buy_price": h.buy_price, "sector": h.sector} for h in portfolio.holdings]
    
    # 1. Compute Portfolio Risk
    if holdings:
        risk_metrics = risk_analytics_engine.calculate_portfolio_risk(holdings)
    else:
        risk_metrics = {
            "var_95": 0.0, "var_99": 0.0, "volatility": 0.0,
            "sharpe_ratio": 0.0, "max_drawdown": 0.0,
            "diversification_score": 0.0, "portfolio_value": 0.0,
            "ticker_allocations": {}, "history": []
        }
        
    # 2. Get Recent Alerts
    alerts = db.query(Alert).filter(Alert.user_id == current_user.id).order_by(Alert.created_at.desc()).limit(5).all()
    unread_count = db.query(Alert).filter(Alert.user_id == current_user.id, Alert.is_read == False).count()
    
    # 3. Check Anomalies on Tickers in Portfolio
    held_tickers = list(risk_metrics["ticker_allocations"].keys())
    active_anomalies = []
    if held_tickers:
        active_anomalies = db.query(Anomaly).filter(
            Anomaly.ticker.in_(held_tickers),
            Anomaly.status == "active"
        ).order_by(Anomaly.date.desc()).limit(10).all()
        
    # 4. Generate AI Market Summary text based on current portfolio indicators
    ai_summary = generate_ai_summary(risk_metrics, active_anomalies, holdings)
    
    # Format Response
    return {
        "portfolio": {
            "holdings": holdings,
            "total_value": risk_metrics["portfolio_value"],
            "allocations": risk_metrics["ticker_allocations"]
        },
        "risk": {
            "var_95": risk_metrics["var_95"],
            "var_99": risk_metrics["var_99"],
            "volatility": risk_metrics["volatility"],
            "sharpe_ratio": risk_metrics["sharpe_ratio"],
            "max_drawdown": risk_metrics["max_drawdown"],
            "diversification_score": risk_metrics["diversification_score"],
            "history": risk_metrics["history"]
        },
        "anomalies": [
            {
                "id": a.id, "ticker": a.ticker, "date": a.date.isoformat(),
                "anomaly_type": a.anomaly_type, "score": a.score,
                "description": a.description, "status": a.status
            } for a in active_anomalies
        ],
        "alerts": [
            {
                "id": al.id, "type": al.type, "severity": al.severity,
                "message": al.message, "is_read": al.is_read, "created_at": al.created_at.isoformat()
            } for al in alerts
        ],
        "unread_alerts_count": unread_count,
        "ai_market_summary": ai_summary
    }

def generate_ai_summary(risk_metrics: Dict[str, Any], anomalies: list, holdings: list) -> str:
    """Generates high-fidelity investment summaries based on computed indicators"""
    if not holdings:
        return "Your portfolio is currently empty. Add stocks (like AAPL, NVDA, TSLA) to initiate real-time AI risk analysis and anomaly scans."
        
    val = risk_metrics["portfolio_value"]
    vol = risk_metrics["volatility"]
    sharpe = risk_metrics["sharpe_ratio"]
    div = risk_metrics["diversification_score"]
    
    # Construct descriptive sentences
    risk_level = "conservative" if vol < 0.15 else "moderate" if vol < 0.25 else "high growth"
    div_status = "well-diversified" if div > 35 else "concentrated"
    
    summary_text = (
        f"WealthGuard AI reports your portfolio valued at ${val:,.2f} is running in a {risk_level} regime "
        f"with an annualized volatility of {vol*100:.1f}%. The Sharpe Ratio is at {sharpe:.2f}, indicating "
        f"{'optimal risk-adjusted performance' if sharpe > 1.5 else 'adequate returns relative to risk' if sharpe > 0.5 else 'suboptimal efficiency; consider reallocating assets'}."
    )
    
    if div_status == "concentrated":
        summary_text += f" Your allocation is concentrated (Diversification Score: {div:.0f}/100). Hedging positions across uncorrelated sectors (e.g. Energy) can further mitigate risk."
    else:
        summary_text += f" Strong diversification is active (Score: {div:.0f}/100), shielding your portfolio value from single-asset market shocks."
        
    # Anomaly commentary
    if anomalies:
        anom_tickers = list(set([a.ticker for a in anomalies]))
        summary_text += (
            f" WARNING: The AI engine has flagged recent anomaly events on {', '.join(anom_tickers)}. "
            f"A hybrid LSTM time-series model has identified abnormal price/volume spikes that warrant defensive coverage. "
            f"Review the anomaly feed cards for complete SHAP feature explanations."
        )
    else:
        summary_text += " No abnormal price or volume anomalies have been detected across your held symbols over the last trading window."
        
    return summary_text
