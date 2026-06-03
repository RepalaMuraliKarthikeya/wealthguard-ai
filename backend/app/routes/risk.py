from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import User, RiskMetric
from app.routes.auth import get_current_user
from app.routes.portfolio import get_or_create_portfolio
from app.services.risk_service import risk_analytics_engine
from app.schemas import RiskMetricResponse
import datetime

router = APIRouter(prefix="/risk", tags=["risk"])

@router.get("/metrics")
def get_portfolio_risk_metrics(
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    """Calculate and return comprehensive risk indicators for the active portfolio"""
    portfolio = get_or_create_portfolio(current_user.id, db)
    holdings = [{"ticker": h.ticker, "quantity": h.quantity, "buy_price": h.buy_price} for h in portfolio.holdings]
    
    if not holdings:
        return {
            "var_95": 0.0, "var_99": 0.0, "volatility": 0.0,
            "sharpe_ratio": 0.0, "max_drawdown": 0.0,
            "diversification_score": 0.0, "portfolio_value": 0.0,
            "ticker_allocations": {}, "history": []
        }
        
    metrics = risk_analytics_engine.calculate_portfolio_risk(holdings)
    
    # Save historical metric point to database
    db_metric = RiskMetric(
        portfolio_id=portfolio.id,
        var_95=metrics["var_95"],
        var_99=metrics["var_99"],
        volatility=metrics["volatility"],
        sharpe_ratio=metrics["sharpe_ratio"],
        max_drawdown=metrics["max_drawdown"],
        diversification_score=metrics["diversification_score"],
        date=datetime.datetime.utcnow()
    )
    db.add(db_metric)
    db.commit()
    
    return metrics

@router.get("/var")
def get_var_metrics(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Retrieve just the Value at Risk (VaR) parameters for the portfolio"""
    portfolio = get_or_create_portfolio(current_user.id, db)
    holdings = [{"ticker": h.ticker, "quantity": h.quantity, "buy_price": h.buy_price} for h in portfolio.holdings]
    
    if not holdings:
        return {"var_95": 0.0, "var_99": 0.0, "portfolio_value": 0.0}
        
    metrics = risk_analytics_engine.calculate_portfolio_risk(holdings)
    return {
        "var_95": metrics["var_95"],
        "var_99": metrics["var_99"],
        "portfolio_value": metrics["portfolio_value"]
    }
