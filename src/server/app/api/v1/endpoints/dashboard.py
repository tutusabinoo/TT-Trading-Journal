from fastapi import APIRouter, Depends, Query, Body, HTTPException
from fastapi.responses import Response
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
    start_date: str = None,
    end_date: str = None,
    limit: int = 50, 
    use_r: bool = Query(True, description="Usa R ou USD"),
    user = Depends(get_current_user)
):
    user_id = user.get("uid")
    return get_user_trades(user_id, limit=limit, sub_account_id=sub_account_id, start_date=start_date, end_date=end_date, use_r=use_r)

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

@router.get("/report/pdf")
async def get_pdf(
    sub_account_id: str = None, 
    start_date: str = None, 
    end_date: str = None,
    use_r: bool = Query(True),
    user = Depends(get_current_user)
):
    user_id = user.get("uid")
    from app.services.dashboard_service import get_full_dashboard_data
    from app.services.pdf_service import generate_overview_pdf
    
    data = get_full_dashboard_data(user_id, sub_account_id, start_date, end_date, use_r)
    pdf_bytes = generate_overview_pdf(data)
    
    filename = f"Relatorio_TT_{start_date or 'Geral'}.pdf"
    return Response(content=pdf_bytes, media_type="application/pdf", headers={
        "Content-Disposition": f"attachment; filename={filename}"
    })

@router.post("/report/ai-insights")
async def request_ai_insights(
    sub_account_id: str = Body(None), 
    start_date: str = Body(None), 
    end_date: str = Body(None),
    use_r: bool = Body(True),
    user = Depends(get_current_user)
):
    user_id = user.get("uid")
    import json
    
    summary = get_dashboard_summary(user_id, sub_account_id, start_date, end_date, use_r)
    analytics = get_performance_analytics(user_id, sub_account_id, start_date, end_date, use_r)
    
    stats_payload = json.dumps({
        "summary": summary,
        "analytics": analytics
    }, indent=2, ensure_ascii=False)
    
    from app.services.rag_service import get_period_insights
    res = get_period_insights(stats_payload, user_id)
    if not res.get("success"):
        raise HTTPException(status_code=400, detail=res.get("message"))
    return res

@router.post("/mentor-feedback")
async def request_mentor_feedback(
    trade_id: str = Body(...),
    lesson_text: str = Body(...),
    user = Depends(get_current_user)
):
    user_id = user.get("uid")
    from app.services.rag_service import get_mentor_feedback
    res = get_mentor_feedback(lesson_text, user_id, trade_id)
    if not res.get("success"):
        raise HTTPException(status_code=400, detail=res.get("message"))
    return res

