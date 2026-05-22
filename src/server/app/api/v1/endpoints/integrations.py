from fastapi import APIRouter, Depends, HTTPException
from app.core.auth import get_current_user
from app.services.firebase_service import save_api_credentials, get_api_credentials, get_sub_accounts
from app.services.bybit_service import BybitService
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
import time

router = APIRouter()

class BybitCredentials(BaseModel):
    api_key: str
    api_secret: str
    alias: str
    linked_account_id: Optional[str] = None

class SyncRequest(BaseModel):
    alias: str
    target_account_id: str
    start_date: Optional[str] = None # ISO format
    end_date: Optional[str] = None   # ISO format

@router.post("/bybit/credentials")
async def save_bybit_creds(creds: BybitCredentials, user = Depends(get_current_user)):
    user_id = user.get("uid")
    save_api_credentials(user_id, {
        "api_key": creds.api_key,
        "api_secret": creds.api_secret,
        "alias": creds.alias,
        "linked_account_id": creds.linked_account_id,
        "provider": "bybit"
    })
    return {"status": "success", "message": "Credenciais Bybit salvas com sucesso"}

@router.get("/bybit/credentials")
async def list_bybit_creds(user = Depends(get_current_user)):
    user_id = user.get("uid")
    creds = get_api_credentials(user_id)
    # Hide secrets
    for c in creds:
        if "api_secret" in c:
            c["api_secret"] = "********"
    return creds
    
@router.get("/bybit/subaccounts")
async def list_bybit_subaccounts(alias: str, user = Depends(get_current_user)):
    user_id = user.get("uid")
    creds_list = get_api_credentials(user_id, alias=alias)
    if not creds_list:
        raise HTTPException(status_code=404, detail="Credenciais não encontradas")
    
    creds = creds_list[0]
    bybit = BybitService(creds["api_key"], creds["api_secret"])
    return bybit.fetch_subaccounts()

@router.post("/bybit/sync")
async def sync_bybit_trades(req: SyncRequest, user = Depends(get_current_user)):
    user_id = user.get("uid")
    
    # 1. Recuperar credenciais
    creds_list = get_api_credentials(user_id, alias=req.alias)
    if not creds_list:
        raise HTTPException(status_code=404, detail="Credenciais não encontradas para este alias")
    
    creds = creds_list[0]
    bybit = BybitService(creds["api_key"], creds["api_secret"])
    
    # 2. Calcular períodos
    startTime = None
    if req.start_date:
        startTime = int(datetime.fromisoformat(req.start_date).timestamp() * 1000)
    
    endTime = None
    if req.end_date:
        endTime = int(datetime.fromisoformat(req.end_date).timestamp() * 1000)
        
    # 3. Pegar risco da subconta para cálculo de R
    sub_accounts = get_sub_accounts(user_id)
    active_acc = next((a for a in sub_accounts if a["id"] == req.target_account_id), None)
    base_risk = 100.0
    if active_acc:
        base_risk = float(active_acc.get("valor_risco_usd", 100.0))
        
    # 4. Sincronizar
    try:
        count = bybit.sync_trades(
            user_id=user_id,
            sub_account_id=req.target_account_id,
            startTime=startTime,
            endTime=endTime,
            base_risk_usd=base_risk
        )
        return {"status": "success", "imported_count": count}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
