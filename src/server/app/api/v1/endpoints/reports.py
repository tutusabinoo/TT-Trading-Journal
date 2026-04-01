from fastapi import APIRouter, Depends, Response
from app.core.auth import get_current_user
from app.services.dashboard_service import get_user_trades
from app.services.report_service import generate_trades_pdf

router = APIRouter()

@router.get("/pdf")
async def export_trades_pdf(
    sub_account_id: str = None,
    user = Depends(get_current_user)
):
    user_id = user.get("uid")
    # Busca todos os trades sem limite para o PDF (ou limite alto)
    trades = get_user_trades(user_id, limit=5000, sub_account_id=sub_account_id)
    
    pdf_bytes = generate_trades_pdf(trades)
    
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"attachment; filename=Historico_Trades_{user_id[:6]}.pdf"
        }
    )
