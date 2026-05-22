from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from app.core.auth import get_current_user
from app.services.firebase_service import (
    save_trade, get_trades, update_trade, delete_trade,
    check_csv_trade_exists, get_sub_accounts
)
from pydantic import BaseModel
from datetime import date, datetime
from typing import Optional, Union
import pandas as pd
import io

router = APIRouter()

class TradeCreate(BaseModel):
    ativo: str
    direcao: str
    setup: Optional[str] = "SMT"
    resultado_r: float
    data: Union[date, datetime, str]
    erro_comum: Optional[str] = None
    motivo_stop: Optional[str] = None
    licao_do_dia: Optional[str] = None
    sentimento: Optional[str] = None
    mfe: Optional[float] = None
    mae: Optional[float] = None
    pnl_usd: Optional[float] = None
    resultado_financeiro: Optional[float] = None
    valor_risco_r: Optional[float] = None
    imagem_url: Optional[str] = None
    conta_id: Optional[str] = None
    tipo: Optional[str] = None
    session: Optional[str] = None
    checklist_score: Optional[int] = None
    pnl_bruto: Optional[float] = None
    taxas_fees: Optional[float] = None
    status_be: Optional[str] = None
    importado_csv: Optional[int] = 0
    acao: Optional[str] = None

class TradeUpdate(BaseModel):
    ativo: Optional[str] = None
    direcao: Optional[str] = None
    setup: Optional[str] = None
    resultado_r: Optional[float] = None
    data: Optional[Union[date, datetime, str]] = None
    erro_comum: Optional[str] = None
    motivo_stop: Optional[str] = None
    licao_do_dia: Optional[str] = None
    sentimento: Optional[str] = None
    mfe: Optional[float] = None
    mae: Optional[float] = None
    pnl_usd: Optional[float] = None
    resultado_financeiro: Optional[float] = None
    valor_risco_r: Optional[float] = None
    imagem_url: Optional[str] = None
    conta_id: Optional[str] = None
    tipo: Optional[str] = None
    session: Optional[str] = None
    checklist_score: Optional[int] = None
    pnl_bruto: Optional[float] = None
    taxas_fees: Optional[float] = None
    status_be: Optional[str] = None
    importado_csv: Optional[int] = None
    acao: Optional[str] = None

@router.post("/")
async def create_trade(trade: TradeCreate, user = Depends(get_current_user)):
    user_id = user.get("uid")
    print(f"RECEBENDO NOVO TRADE: {trade.ativo} para Usuario {user_id}")
    trade_data = trade.model_dump()
    if isinstance(trade_data["data"], (date, datetime)):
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
    
    # Sincronização Legada
    if "direcao" in trade_data and not trade_data.get("tipo"):
        trade_data["tipo"] = trade_data["direcao"]
    if "pnl_usd" in trade_data and not trade_data.get("resultado_financeiro"):
        trade_data["resultado_financeiro"] = trade_data["pnl_usd"]
    
    save_trade(user_id, trade_data)
    return {"status": "success", "message": "Trade adicionado com sucesso"}

@router.put("/{trade_id}")
async def edit_trade(trade_id: str, trade: TradeUpdate, user = Depends(get_current_user)):
    user_id = user.get("uid")
    print(f"ATUALIZANDO TRADE {trade_id}: {trade.ativo} para Usuario {user_id}")
    trade_data = trade.model_dump(exclude_unset=True)
    if "data" in trade_data and trade_data["data"]:
        if isinstance(trade_data["data"], (date, datetime)):
            trade_data["data"] = trade_data["data"].isoformat()
    
    # Sincronização Legada
    if "direcao" in trade_data:
        trade_data["tipo"] = trade_data["direcao"]
    if "pnl_usd" in trade_data:
        trade_data["resultado_financeiro"] = trade_data["pnl_usd"]
        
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

@router.post("/import-csv")
async def import_csv(
    file: UploadFile = File(...),
    sub_account_id: str = Form(...),
    user = Depends(get_current_user)
):
    user_id = user.get("uid")
    content = await file.read()
    
    try:
        # Check if sub_account_id exists and retrieve risk value
        sub_accounts = get_sub_accounts(user_id)
        active_acc = next((a for a in sub_accounts if a.get("id") == sub_account_id), None)
        if not active_acc:
            raise HTTPException(status_code=400, detail="Subconta não encontrada ou inválida.")
            
        base_risk = 100.0
        banca = float(active_acc.get("tamanho_banca_usd", 0))
        risco_pct = float(active_acc.get("risco_pct", 1.0))
        if banca > 0 and risco_pct > 0:
            base_risk = (banca * risco_pct) / 100.0
        else:
            base_risk = float(active_acc.get("valor_risco_usd", 100.0))
            
        # Parse CSV
        df = pd.read_csv(io.BytesIO(content))
        
        # Verify required headers
        required_cols = ["Tempo", "PnL realizado (valor)", "PnL realizado (moeda)", "Ação"]
        missing_cols = [col for col in required_cols if col not in df.columns]
        if missing_cols:
            raise HTTPException(
                status_code=400,
                detail=f"Formato de CSV inválido. Colunas ausentes: {', '.join(missing_cols)}"
            )
            
        import re
        imported_count = 0
        
        for _, row in df.iterrows():
            tempo_str = str(row.get("Tempo", "")).strip()
            if not tempo_str or tempo_str.lower() == "nan":
                continue
                
            dt = None
            for fmt in ("%Y-%m-%d %H:%M:%S", "%Y-%m-%d %H:%M", "%d/%m/%Y %H:%M:%S", "%d/%m/%Y %H:%M", "%Y-%m-%d"):
                try:
                    dt = datetime.strptime(tempo_str, fmt)
                    break
                except ValueError:
                    continue
            
            if dt is None:
                try:
                    dt = datetime.fromisoformat(tempo_str)
                except Exception:
                    dt = datetime.now()
                    
            data_iso = dt.strftime("%Y-%m-%dT%H:%M:%S")
            
            pnl = float(row.get("PnL realizado (valor)", 0.0))
            acao_text = str(row.get("Ação", ""))
            
            # Extract Symbol
            match = re.search(r"symbol\s+([^\s]+)", acao_text)
            if match:
                symbol_raw = match.group(1)
                symbol_raw = symbol_raw.strip(".,;!")
                ativo = symbol_raw.split(":")[-1].upper()
            else:
                ativo = "UNKNOWN"
                
            # Extract Direction
            acao_lower = acao_text.lower()
            if "long" in acao_lower:
                direcao = "LONG"
            elif "short" in acao_lower:
                direcao = "SHORT"
            else:
                direcao = "LONG" # Fallback
                
            # Session
            hour = dt.hour
            if 2 <= hour < 9:
                session = "Londres"
            elif 9 <= hour < 17:
                session = "Nova York"
            else:
                session = "Ásia"
                
            # Calculate R
            resultado_r = round(pnl / base_risk, 2) if base_risk > 0 else 0.0
            
            # Avoid Duplicates
            if check_csv_trade_exists(user_id, sub_account_id, data_iso, ativo, pnl):
                continue
                
            # Build payload
            trade_data = {
                "conta_id": sub_account_id,
                "data": data_iso,
                "ativo": ativo,
                "direcao": direcao,
                "tipo": direcao,
                "pnl_usd": pnl,
                "resultado_financeiro": pnl,
                "pnl_bruto": pnl,
                "taxas_fees": 0.0,
                "resultado_r": resultado_r,
                "session": session,
                "setup": "Importado via CSV",
                "importado_csv": 1,
                "sentimento": "",
                "erro_comum": "",
                "licao_do_dia": "",
                "mfe": None,
                "mae": None,
                "checklist_score": 0,
                "status_be": "BE" if -0.2 <= resultado_r <= 0.2 else None
            }
            
            save_trade(user_id, trade_data)
            imported_count += 1
            
        return {"status": "success", "imported_count": imported_count}
    except HTTPException as he:
        raise he
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Erro ao processar arquivo: {str(e)}")

@router.post("/{trade_id}/concluir-acao")
async def finish_action(trade_id: str, user = Depends(get_current_user)):
    user_id = user.get("uid")
    update_trade(user_id, trade_id, acao_concluida=1)
    return {"status": "success", "message": "Ação concluída com sucesso"}
