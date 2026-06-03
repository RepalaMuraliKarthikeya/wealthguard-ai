from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models import User, Alert
from app.schemas import AlertResponse, AlertUpdate
from app.routes.auth import get_current_user

router = APIRouter(prefix="/alerts", tags=["alerts"])

@router.get("", response_model=List[AlertResponse])
def get_user_alerts(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Fetch all alerts for the logged-in user, sorted by date (newest first)"""
    alerts = db.query(Alert).filter(Alert.user_id == current_user.id).order_by(Alert.created_at.desc()).limit(100).all()
    return alerts

@router.put("/{alert_id}", response_model=AlertResponse)
def update_alert_status(
    alert_id: int,
    alert_update: AlertUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Mark an alert as read or unread"""
    alert = db.query(Alert).filter(Alert.id == alert_id, Alert.user_id == current_user.id).first()
    if not alert:
        raise HTTPException(
            status_code=404,
            detail="Alert not found"
        )
    alert.is_read = alert_update.is_read
    db.commit()
    db.refresh(alert)
    return alert

@router.delete("/{alert_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_alert(
    alert_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete a specific alert"""
    alert = db.query(Alert).filter(Alert.id == alert_id, Alert.user_id == current_user.id).first()
    if not alert:
        raise HTTPException(
            status_code=404,
            detail="Alert not found"
        )
    db.delete(alert)
    db.commit()
    return None
