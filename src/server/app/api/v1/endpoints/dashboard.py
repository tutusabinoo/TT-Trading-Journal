from fastapi import APIRouter, Depends, Query
from app.core.auth import get_current_user
from app.services.dashboard_service import get_dashboard_summary, get_user_trades, get_equity_curve, get_performance_analytics

router = APIRouter()

@router.get("/summary")
async def get_summary(
    sub_account_id: str = None, 
    start_date: str = None, 
    end_date: str = None,
    use_r: bool = Query(True, description="Usa R ou USD"),
    user = Depends(get_current_user)
):
    user_id = user.get("uid")
    return get_dashboard_summary(user_id, sub_account_id, start_date, end_date, use_r)

@router.get("/analytics")
async def get_analytics(
    sub_account_id: str = None, 
    start_date: str = None, 
    end_date: str = None,
    use_r: bool = Query(True, description="Usa R ou USD"),
    user = Depends(get_current_user)
):
    user_id = user.get("uid")
    return get_performance_analytics(user_id, sub_account_id, start_date, end_date, use_r)

@router.get("/trades")
async def get_trades(
    sub_account_id: str = None,
    limit: int = 50, 
    use_r: bool = Query(True, description="Usa R ou USD"),
    user = Depends(get_current_user)
):
    user_id = user.get("uid")
    return get_user_trades(user_id, limit=limit, sub_account_id=sub_account_id, use_r=use_r)

@router.get("/equity-curve")
async def get_equity(
    sub_account_id: str = None, 
    start_date: str = None, 
    end_date: str = None,
    use_r: bool = Query(True, description="Usa R ou USD"),
    user = Depends(get_current_user)
):
    user_id = user.get("uid")
    return get_equity_curve(user_id, sub_account_id, start_date, end_date, use_r)

