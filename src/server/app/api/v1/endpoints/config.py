from fastapi import APIRouter, Depends, HTTPException
from app.core.auth import get_current_user
from app.services.firebase_service import (
    get_user_config, 
    save_user_config, 
    get_sub_accounts, 
    save_sub_account, 
    update_sub_account, 
    delete_sub_account,
    create_user_invite,
    send_password_reset_email,
    buscar_mentores,
    conceder_acesso_mentor,
    remover_acesso_mentor
)
from pydantic import BaseModel
from typing import List, Dict, Optional

router = APIRouter()

ADMIN_EMAIL = "arthursabino08@gmail.com"

class UserConfigUpdate(BaseModel):
    nome: Optional[str] = None
    share_with_mentors: Optional[bool] = None
    rules: Optional[Dict[str, str]] = None # motivo_stop -> acao

class SubAccountCreate(BaseModel):
    nome: str
    tamanho_banca_usd: float
    risco_pct: float
    print_obrigatorio: str = "Não"

class SubAccountUpdate(BaseModel):
    nome: Optional[str] = None
    tamanho_banca_usd: Optional[float] = None
    risco_pct: Optional[float] = None
    print_obrigatorio: Optional[str] = None

class UserInvite(BaseModel):
    nome: str
    email: str

class MentorPromotion(BaseModel):
    email: str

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
    save_user_config(user_id, update.model_dump(exclude_unset=True))
    return {"status": "success"}

@router.get("/accounts")
async def list_accounts(user = Depends(get_current_user)):
    user_id = user.get("uid")
    return get_sub_accounts(user_id)

@router.post("/accounts")
async def create_account(acc: SubAccountCreate, user = Depends(get_current_user)):
    user_id = user.get("uid")
    acc_id = save_sub_account(user_id, acc.model_dump())
    return {"id": acc_id, "status": "success"}

@router.put("/accounts/{account_id}")
async def modify_account(account_id: str, acc: SubAccountUpdate, user = Depends(get_current_user)):
    user_id = user.get("uid")
    update_sub_account(user_id, account_id, acc.model_dump(exclude_unset=True))
    return {"status": "success"}

@router.delete("/accounts/{account_id}")
async def remove_account(account_id: str, user = Depends(get_current_user)):
    user_id = user.get("uid")
    delete_sub_account(user_id, account_id)
    return {"status": "success"}

# --- ADMIN ENDPOINTS ---

@router.post("/invite")
async def invite_user(invite: UserInvite, user = Depends(get_current_user)):
    if user.get("email") != ADMIN_EMAIL:
        raise HTTPException(status_code=403, detail="Acesso negado.")
    
    try:
        create_user_invite(invite.email, invite.nome)
        send_password_reset_email(invite.email)
        return {"status": "success", "message": f"Convite enviado para {invite.email}"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/mentors")
async def list_mentors(user = Depends(get_current_user)):
    if user.get("email") != ADMIN_EMAIL:
        raise HTTPException(status_code=403, detail="Acesso negado.")
    return buscar_mentores()

@router.post("/mentors/promote")
async def promote_mentor(promo: MentorPromotion, user = Depends(get_current_user)):
    if user.get("email") != ADMIN_EMAIL:
        raise HTTPException(status_code=403, detail="Acesso negado.")
    
    success, message = conceder_acesso_mentor(promo.email)
    if not success:
        raise HTTPException(status_code=400, detail=message)
    return {"status": "success", "message": message}

@router.delete("/mentors/{email}")
async def revoke_mentor(email: str, user = Depends(get_current_user)):
    if user.get("email") != ADMIN_EMAIL:
        raise HTTPException(status_code=403, detail="Acesso negado.")
    
    success, message = remover_acesso_mentor(email)
    if not success:
        raise HTTPException(status_code=400, detail=message)
    return {"status": "success", "message": message}
