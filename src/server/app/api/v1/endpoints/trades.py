from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from app.core.auth import get_current_user
from app.services.firebase_service import save_trade, get_trades, update_trade, delete_trade
from pydantic import BaseModel
from datetime import date
from typing import Optional
import pandas as pd
import io

router = APIRouter()

class TradeCreate(BaseModel):
    ativo: str
    direcao: str
    setup: Optional[str] = "SMT"
    resultado_r: float
    data: date
    erro_comum: Optional[str] = None
    motivo_stop: Optional[str] = None
    licao_do_dia: Optional[str] = None
    imagem_url: Optional[str] = None
    conta_id: Optional[str] = None

class TradeUpdate(BaseModel):
    ativo: Optional[str] = None
    direcao: Optional[str] = None
    setup: Optional[str] = None
    resultado_r: Optional[float] = None
    data: Optional[date] = None
    erro_comum: Optional[str] = None
    motivo_stop: Optional[str] = None
    licao_do_dia: Optional[str] = None
    imagem_url: Optional[str] = None
    conta_id: Optional[str] = None

@router.post("/")
async def create_trade(trade: TradeCreate, user = Depends(get_current_user)):
    user_id = user.get("uid")
    trade_data = trade.model_dump()
    trade_data["data"] = trade_data["data"].isoformat()
    
    # Lógica de Disciplina (Resolução de Ação Automática)
    if trade_data.get("motivo_stop"):
        from app.services.firebase_service import get_user_config
        config = get_user_config(user_id)
        if config and "rules" in config:
            rules = config["rules"]
            # Tenta encontrar a ação para o motivo
            motivo = trade_data["motivo_stop"]
            if motivo in rules:
                trade_data["acao"] = rules[motivo]
    
    save_trade(user_id, trade_data)
    return {"status": "success", "message": "Trade adicionado com sucesso"}

@router.put("/{trade_id}")
async def edit_trade(trade_id: str, trade: TradeUpdate, user = Depends(get_current_user)):
    trade_data = trade.model_dump(exclude_unset=True)
    if "data" in trade_data and trade_data["data"]:
        trade_data["data"] = trade_data["data"].isoformat()
    
    user_id = user.get("uid")
    update_trade(user_id, trade_id, **trade_data)
    return {"status": "success", "message": "Trade atualizado com sucesso"}

@router.delete("/{trade_id}")
async def remove_trade(trade_id: str, user = Depends(get_current_user)):
    user_id = user.get("uid")
    delete_trade(user_id, trade_id)
    return {"status": "success", "message": "Trade excluído com sucesso"}

@router.post("/import")
async def import_trades(file: UploadFile = File(...), user = Depends(get_current_user)):
    user_id = user.get("uid")
    content = await file.read()
    
    try:
        df = pd.read_csv(io.BytesIO(content))
        # Basic validation of expected columns
        if "Ativo" not in df.columns or "R" not in df.columns:
            raise HTTPException(status_code=400, detail="Formato de CSV inválido. Colunas 'Ativo' e 'R' são obrigatórias.")
        
        imported_count = 0
        for _, row in df.iterrows():
            trade_data = {
                "ativo": str(row.get("Ativo", "UNKNOWN")),
                "direcao": str(row.get("Direção", "LONG")),
                "setup": str(row.get("Setup", "SMT")),
                "resultado_r": float(row.get("R", 0)),
                "data": str(row.get("Data", date.today().isoformat())),
                "importado_csv": 1
            }
            save_trade(user_id, trade_data)
            imported_count += 1
            
        return {"status": "success", "message": f"{imported_count} trades importados com sucesso"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/{trade_id}/concluir-acao")
async def finish_action(trade_id: str, user = Depends(get_current_user)):
    user_id = user.get("uid")
    update_trade(user_id, trade_id, acao_concluida=1)
    return {"status": "success", "message": "Ação concluída com sucesso"}
