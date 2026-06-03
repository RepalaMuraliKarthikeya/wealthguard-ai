from fastapi import APIRouter, Depends, HTTPException, Query
from typing import List, Dict, Any
from app.services.yfinance_service import market_data_service, TICKERS
from app.routes.auth import get_current_user
from app.models import User

router = APIRouter(prefix="/market", tags=["market"])

@router.get("/live")
def get_live_prices(current_user: User = Depends(get_current_user)):
    """Fetch the latest status and daily metrics for all supported tickers"""
    results = {}
    for ticker in TICKERS:
        try:
            df = market_data_service.get_ticker_data(ticker, days=15)
            if df.empty:
                continue
            last_row = df.iloc[-1]
            prev_row = df.iloc[-2] if len(df) > 1 else last_row
            
            close = float(last_row["close"])
            prev_close = float(prev_row["close"])
            change = close - prev_close
            change_pct = (change / prev_close) * 100 if prev_close != 0 else 0.0
            
            results[ticker] = {
                "price": close,
                "change": change,
                "change_percent": change_pct,
                "volume": int(last_row["volume"]),
                "rsi": float(last_row["rsi"]),
                "rolling_volatility": float(last_row["rolling_volatility"]),
                "updated_at": last_row["date"].isoformat() if hasattr(last_row["date"], "isoformat") else str(last_row["date"])
            }
        except Exception as e:
            print(f"Error fetching live data for {ticker}: {e}")
            
    return results

@router.get("/history")
def get_ticker_history(
    ticker: str = Query(..., description="Stock symbol, e.g. AAPL"),
    days: int = Query(365, description="Number of days of history"),
    current_user: User = Depends(get_current_user)
):
    """Fetch structured historical timeline with indicators for a specific ticker"""
    if ticker.upper() not in TICKERS:
        raise HTTPException(
            status_code=400,
            detail=f"Ticker {ticker} is not supported. Supported: {TICKERS}"
        )
        
    df = market_data_service.get_ticker_data(ticker.upper(), days=days)
    if df.empty:
        raise HTTPException(
            status_code=404,
            detail=f"Historical data not found for ticker {ticker}"
        )
        
    records = []
    for _, row in df.iterrows():
        dt = row["date"]
        records.append({
            "date": dt.strftime("%Y-%m-%d") if hasattr(dt, "strftime") else str(dt),
            "open": float(row["open"]),
            "high": float(row["high"]),
            "low": float(row["low"]),
            "close": float(row["close"]),
            "volume": int(row["volume"]),
            "daily_return": float(row["daily_return"]),
            "rolling_volatility": float(row["rolling_volatility"]),
            "rsi": float(row["rsi"]),
            "macd_line": float(row["macd_line"]),
            "macd_signal": float(row["macd_signal"]),
            "bb_width": float(row["bb_width"])
        })
    return records
