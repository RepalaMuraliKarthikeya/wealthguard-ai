from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models import User, Portfolio, Holding
from app.schemas import PortfolioResponse, HoldingCreate, HoldingResponse
from app.routes.auth import get_current_user
from app.services.yfinance_service import Sector_Map

router = APIRouter(prefix="/portfolio", tags=["portfolio"])

def get_or_create_portfolio(user_id: int, db: Session) -> Portfolio:
    portfolio = db.query(Portfolio).filter(Portfolio.user_id == user_id).first()
    if not portfolio:
        portfolio = Portfolio(user_id=user_id, name="Default Portfolio")
        db.add(portfolio)
        db.commit()
        db.refresh(portfolio)
    return portfolio

@router.get("", response_model=PortfolioResponse)
def get_portfolio(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    portfolio = get_or_create_portfolio(current_user.id, db)
    return portfolio

@router.post("/holdings", response_model=HoldingResponse, status_code=status.HTTP_201_CREATED)
def add_holding(holding_in: HoldingCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    portfolio = get_or_create_portfolio(current_user.id, db)
    
    # Check if ticker is already held, if so, merge or reject. Let's merge or just create a new record. Let's create new.
    # Sector lookup
    sector = Sector_Map.get(holding_in.ticker.upper(), "Other")
    
    new_holding = Holding(
        portfolio_id=portfolio.id,
        ticker=holding_in.ticker.upper(),
        quantity=holding_in.quantity,
        buy_price=holding_in.buy_price,
        purchase_date=holding_in.purchase_date,
        sector=sector
    )
    db.add(new_holding)
    db.commit()
    db.refresh(new_holding)
    return new_holding

@router.put("/holdings/{holding_id}", response_model=HoldingResponse)
def update_holding(holding_id: int, holding_in: HoldingCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    portfolio = get_or_create_portfolio(current_user.id, db)
    holding = db.query(Holding).filter(Holding.id == holding_id, Holding.portfolio_id == portfolio.id).first()
    if not holding:
        raise HTTPException(
            status_code=404,
            detail="Holding not found"
        )
        
    holding.quantity = holding_in.quantity
    holding.buy_price = holding_in.buy_price
    if holding_in.purchase_date:
        holding.purchase_date = holding_in.purchase_date
        
    db.commit()
    db.refresh(holding)
    return holding

@router.delete("/holdings/{holding_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_holding(holding_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    portfolio = get_or_create_portfolio(current_user.id, db)
    holding = db.query(Holding).filter(Holding.id == holding_id, Holding.portfolio_id == portfolio.id).first()
    if not holding:
        raise HTTPException(
            status_code=404,
            detail="Holding not found"
        )
    db.delete(holding)
    db.commit()
    return None
