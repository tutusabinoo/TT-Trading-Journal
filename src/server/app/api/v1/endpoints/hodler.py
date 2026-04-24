from fastapi import APIRouter, Depends, HTTPException
from app.core.auth import get_current_user
from app.services.hodler_service import get_hodler_portfolio, get_hodler_history, save_hold
from pydantic import BaseModel
from datetime import date
from typing import Optional

router = APIRouter()

class HoldCreate(BaseModel):
    ativo: str
    quantidade: float
    preco_entrada: float
    valor_investido: float
    data: date
    notas: Optional[str] = None

@router.get("/portfolio")
async def get_portfolio(user = Depends(get_current_user)):
    user_id = user.get("uid")
    return get_hodler_portfolio(user_id)

@router.get("/history")
async def get_history(user = Depends(get_current_user)):
    user_id = user.get("uid")
    return get_hodler_history(user_id)

@router.post("/launch")
async def launch_hold(hold: HoldCreate, user = Depends(get_current_user)):
    user_id = user.get("uid")
    hold_data = hold.model_dump()
    hold_data["data"] = hold_data["data"].isoformat()
    doc_id = save_hold(user_id, hold_data)
    return {"status": "success", "id": doc_id}
