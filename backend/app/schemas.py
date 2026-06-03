from pydantic import BaseModel, EmailStr
from typing import List, Optional
from datetime import datetime

# Token Schemas
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

# User Schemas
class UserBase(BaseModel):
    email: EmailStr
    full_name: Optional[str] = None

class UserCreate(UserBase):
    password: str

class UserResponse(UserBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

# Holding Schemas
class HoldingBase(BaseModel):
    ticker: str
    quantity: float
    buy_price: float
    purchase_date: Optional[datetime] = None
    sector: Optional[str] = None

class HoldingCreate(HoldingBase):
    pass

class HoldingResponse(HoldingBase):
    id: int
    portfolio_id: int
    purchase_date: datetime

    class Config:
        from_attributes = True

# Portfolio Schemas
class PortfolioBase(BaseModel):
    name: str

class PortfolioCreate(PortfolioBase):
    pass

class PortfolioResponse(PortfolioBase):
    id: int
    user_id: int
    created_at: datetime
    holdings: List[HoldingResponse] = []

    class Config:
        from_attributes = True

# Risk Metric Schemas
class RiskMetricResponse(BaseModel):
    id: int
    portfolio_id: int
    date: datetime
    var_95: float
    var_99: float
    volatility: float
    sharpe_ratio: float
    max_drawdown: float
    diversification_score: float

    class Config:
        from_attributes = True

# Anomaly Schemas
class AnomalyResponse(BaseModel):
    id: int
    ticker: str
    date: datetime
    anomaly_type: str
    score: float
    description: Optional[str] = None
    features_json: Optional[str] = None
    status: str

    class Config:
        from_attributes = True

# Alert Schemas
class AlertResponse(BaseModel):
    id: int
    user_id: int
    type: str
    severity: str
    message: str
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True

class AlertUpdate(BaseModel):
    is_read: bool
