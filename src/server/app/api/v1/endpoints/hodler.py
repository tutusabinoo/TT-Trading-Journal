from fastapi import APIRouter, Depends, HTTPException
from app.core.auth import get_current_user
from app.services.hodler_service import get_hodler_portfolio, get_hodler_history, save_hold
from pydantic import BaseModel
from datetime import date
from typing import Optional, Literal
from fastapi import APIRouter, Depends, HTTPException, Header
import os

router = APIRouter()

class HoldCreate(BaseModel):
    ativo: str
    quantidade: float
    preco_entrada: float
    valor_investido: float
    tipo: Literal['BUY', 'SELL']
    data: date
    notas: Optional[str] = None

@router.get("/portfolio")
async def get_portfolio(days: Optional[int] = None, user = Depends(get_current_user)):
    user_id = user.get("uid")
    return get_hodler_portfolio(user_id, days)

@router.get("/history")
async def get_history(user = Depends(get_current_user)):
    user_id = user.get("uid")
    return get_hodler_history(user_id)

@router.get("/snapshots")
async def get_snapshots(days: Optional[int] = None, user = Depends(get_current_user)):
    user_id = user.get("uid")
    from app.services.hodler_service import get_portfolio_history
    return get_portfolio_history(user_id, days)

@router.post("/launch")
async def launch_hold(hold: HoldCreate, user = Depends(get_current_user)):
    user_id = user.get("uid")
    hold_data = hold.model_dump()
    hold_data["data"] = hold_data["data"].isoformat()
    doc_id = save_hold(user_id, hold_data)
    return {"status": "success", "id": doc_id}

@router.post("/snapshot")
async def trigger_snapshot(
    x_secret_token: Optional[str] = Header(None),
    user = Depends(get_current_user)
):
    # Validar token de segurança (ex: definido em variável de ambiente)
    expected_token = os.getenv("SNAPSHOT_SECRET_TOKEN", "default_secret")
    if x_secret_token != expected_token:
        raise HTTPException(status_code=403, detail="Acesso negado: Token de segurança inválido.")
    
    user_id = user.get("uid")
    try:
        from app.services.hodler_service import create_portfolio_snapshot
        snapshot = create_portfolio_snapshot(user_id)
        return {"status": "success", "snapshot": snapshot}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
