from fastapi import APIRouter, Depends, HTTPException
from app.core.auth import get_current_user
from app.services.firebase_service import (
    get_user_config, 
    save_user_config, 
    get_sub_accounts, 
    save_sub_account, 
    update_sub_account, 
    delete_sub_account
)
from pydantic import BaseModel
from typing import List, Dict, Optional

router = APIRouter()

class UserConfigUpdate(BaseModel):
    nome: Optional[str] = None
    share_with_mentors: Optional[bool] = None
    rules: Optional[Dict[str, str]] = None # motivo_stop -> acao

class SubAccountCreate(BaseModel):
    nome: str
    valor_risco_usd: float
    risco_pct: float

@router.get("/me")
async def get_my_config(user = Depends(get_current_user)):
    user_id = user.get("uid")
    config = get_user_config(user_id)
    if not config:
        config = {}
    
    # Defaults
    config.setdefault("nome", "Trader")
    config.setdefault("share_with_mentors", False)
    config.setdefault("rules", {})
    
    return config

@router.post("/me")
async def update_my_config(update: UserConfigUpdate, user = Depends(get_current_user)):
    user_id = user.get("uid")
    save_user_config(user_id, update.dict(exclude_unset=True))
    return {"status": "success"}

@router.get("/accounts")
async def list_accounts(user = Depends(get_current_user)):
    user_id = user.get("uid")
    return get_sub_accounts(user_id)

@router.post("/accounts")
async def create_account(acc: SubAccountCreate, user = Depends(get_current_user)):
    user_id = user.get("uid")
    acc_id = save_sub_account(user_id, acc.dict())
    return {"id": acc_id, "status": "success"}

@router.delete("/accounts/{account_id}")
async def remove_account(account_id: str, user = Depends(get_current_user)):
    # Basic security check would be needed to ensure account belongs to user
    delete_sub_account(account_id)
    return {"status": "success"}
