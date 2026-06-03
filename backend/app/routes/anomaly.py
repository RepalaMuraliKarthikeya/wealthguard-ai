from fastapi import APIRouter, Depends, HTTPException, Query, Body
from sqlalchemy.orm import Session
from typing import List, Dict, Any
from app.database import get_db
from app.models import User, Anomaly, Alert
from app.routes.auth import get_current_user
from app.services.yfinance_service import market_data_service, TICKERS
from app.ml.inference import ml_inference_engine
import json
import datetime

router = APIRouter(tags=["anomaly"])

@router.get("/anomaly/detect")
def detect_ticker_anomalies(
    ticker: str = Query(..., description="Stock symbol to analyze"),
    days: int = Query(90, description="Window of days to analyze"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Scan a ticker's history, log any anomalies, and generate alerts if needed"""
    ticker_upper = ticker.upper()
    if ticker_upper not in TICKERS:
        raise HTTPException(
            status_code=400,
            detail=f"Ticker {ticker} is not supported. Supported: {TICKERS}"
        )
        
    df = market_data_service.get_ticker_data(ticker_upper, days=days)
    if df.empty:
        raise HTTPException(status_code=404, detail="No market data retrieved to analyze.")
        
    detected = ml_inference_engine.detect_anomalies(df)
    
    # Save newly detected anomalies to database and create alerts
    new_anomalies = []
    for item in detected:
        # Check if already exists in database (same ticker, same date)
        # Parse timestamp safely
        date_dt = datetime.datetime.fromisoformat(item["date"].replace("Z", "+00:00")).replace(tzinfo=None)
        existing = db.query(Anomaly).filter(
            Anomaly.ticker == item["ticker"],
            Anomaly.date == date_dt
        ).first()
        
        if not existing:
            new_anom = Anomaly(
                ticker=item["ticker"],
                date=date_dt,
                anomaly_type=item["anomaly_type"],
                score=item["score"],
                description=item["description"],
                features_json=json.dumps(item["features"]),
                status="active"
            )
            db.add(new_anom)
            db.commit()
            db.refresh(new_anom)
            new_anomalies.append(new_anom)
            
            # Create user alert for this anomaly
            severity = "high" if item["score"] > 0.85 else "medium"
            alert = Alert(
                user_id=current_user.id,
                type="anomaly",
                severity=severity,
                message=f"AI Anomaly Alert: {item['ticker']} flagged for abnormal {item['anomaly_type']} on {date_dt.strftime('%Y-%m-%d')}. Score: {item['score']:.2f}. Description: {item['description']}",
                is_read=False
            )
            db.add(alert)
            db.commit()
            
    # Load all registered anomalies for this ticker to return
    all_anomalies = db.query(Anomaly).filter(Anomaly.ticker == ticker_upper).order_by(Anomaly.date.desc()).limit(20).all()
    return all_anomalies

@router.post("/explain/shap")
def explain_anomaly_features(
    features: Dict[str, float] = Body(..., example={
        "daily_return": -0.075,
        "rolling_volatility": 0.042,
        "sma_20": 172.5,
        "sma_50": 178.2,
        "momentum": -0.09,
        "volume_spike": 4.5,
        "rsi": 18.5,
        "macd_line": -2.4,
        "macd_signal": -1.8,
        "bb_width": 0.15
    }),
    current_user: User = Depends(get_current_user)
):
    """
    Explain the anomaly probability using SHAP values.
    Returns feature contributions pushing the output score up or down.
    """
    explanation = ml_inference_engine.get_shap_explanation(features)
    return explanation
