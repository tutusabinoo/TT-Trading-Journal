from fastapi import APIRouter, Depends
from app.core.auth import get_current_user
from app.services.dashboard_service import get_dashboard_summary, get_user_trades, get_equity_curve, get_performance_analytics

router = APIRouter()

@router.get("/summary")
async def get_summary(
    sub_account_id: str = None, 
    start_date: str = None, 
    end_date: str = None,
    user = Depends(get_current_user)
):
    user_id = user.get("uid")
    return get_dashboard_summary(user_id, sub_account_id, start_date, end_date)

@router.get("/analytics")
async def get_analytics(
    sub_account_id: str = None, 
    start_date: str = None, 
    end_date: str = None,
    user = Depends(get_current_user)
):
    user_id = user.get("uid")
    return get_performance_analytics(user_id, sub_account_id, start_date, end_date)

@router.get("/trades")
async def get_trades(
    sub_account_id: str = None,
    limit: int = 50, 
    user = Depends(get_current_user)
):
    user_id = user.get("uid")
    return get_user_trades(user_id, limit=limit, sub_account_id=sub_account_id)

@router.get("/equity-curve")
async def get_equity(
    sub_account_id: str = None, 
    start_date: str = None, 
    end_date: str = None,
    user = Depends(get_current_user)
):
    user_id = user.get("uid")
    return get_equity_curve(user_id, sub_account_id, start_date, end_date)

