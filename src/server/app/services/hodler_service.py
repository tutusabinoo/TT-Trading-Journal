from app.services.firebase_service import db
from google.cloud.firestore_v1.base_query import FieldFilter
from app.services.price_service import get_crypto_price
from typing import Optional

def get_hodler_portfolio(user_id: str, days: Optional[int] = None):
    # 1. Fetch Configs (Alvo Ideal)
    doc_ref = db.collection("holds_config").document(user_id)
    doc = doc_ref.get()
    ativos_ideal = {}
    if doc.exists:
        ativos_ideal = doc.to_dict().get("ativos", {})

    # 1.5 Fetch Start of Period Snapshot if requested
    period_start_value = None
    if days is not None:
        from datetime import datetime, timedelta, timezone
        target_date = (datetime.now(timezone.utc) - timedelta(days=days)).strftime("%Y-%m-%d")
        
        # Search for the snapshot closest to or equal to target_date
        snap_query = db.collection("holds_portfolio_history")\
            .where(filter=FieldFilter("user_id", "==", user_id))\
            .where(filter=FieldFilter("data", ">=", target_date))\
            .order_by("data")\
            .limit(1)\
            .stream()
        
        snap_doc = next(snap_query, None)
        if snap_doc:
            period_start_value = snap_doc.to_dict().get("patrimonio_usd")

    # 2. Fetch Transactions
    query = db.collection("holds_transactions").where(filter=FieldFilter("user_id", "==", user_id)).stream()
    
    transactions = []
    for trans_doc in query:
        t = trans_doc.to_dict()
        t["id"] = trans_doc.id
        
        # Mapping legacy fields
        if "preco" in t and "preco_entrada" not in t:
            t["preco_entrada"] = t["preco"]
        
        # Mapping legacy tipo
        raw_tipo = t.get("tipo", "BUY")
        if raw_tipo == "Compra": t["tipo"] = "BUY"
        elif raw_tipo == "Venda": t["tipo"] = "SELL"
        else: t["tipo"] = raw_tipo
        
        # Handle legacy negative quantities
        raw_qty = float(t.get("quantidade", 0))
        if raw_qty < 0:
            t["quantidade"] = abs(raw_qty)
            t["tipo"] = "SELL"
        else:
            t["quantidade"] = raw_qty
            
        transactions.append(t)
    
    # Sort chronologically for Price Average calculation
    transactions.sort(key=lambda x: x.get("data", ""))

    assets_stats = {} # { "BTC": {"qty": 0.0, "total_cost": 0.0, "avg_price": 0.0} }
    total_invested_net = 0.0

    for t in transactions:
        ativo = t.get("ativo", "")
        qtd = float(t.get("quantidade", 0))
        preco = float(t.get("preco_entrada", 0))
        tipo = t.get("tipo", "BUY")
        
        if ativo not in assets_stats:
            assets_stats[ativo] = {"qty": 0.0, "total_cost": 0.0, "avg_price": 0.0}
            
        stats = assets_stats[ativo]
        
        if tipo == "BUY":
            stats["total_cost"] += (qtd * preco)
            stats["qty"] += qtd
            if stats["qty"] > 0:
                stats["avg_price"] = stats["total_cost"] / stats["qty"]
            total_invested_net += (qtd * preco)
        else: # SELL
            if stats["qty"] > 0:
                # Proportional reduction of cost basis
                realized_cost = (qtd / stats["qty"]) * stats["total_cost"]
                stats["total_cost"] -= realized_cost
                stats["qty"] -= qtd
                # avg_price stays the same
                total_invested_net -= (qtd * stats["avg_price"]) # Reducing net cost basis

    # 3. Calculate Real Time Portfolio
    patrimonio_atual_usd = 0.0
    distribution = []
    
    all_assets = set(list(ativos_ideal.keys()) + list(assets_stats.keys()))

    for ativo in all_assets:
        alvo_pct = float(ativos_ideal.get(ativo, 0.0))
        stats = assets_stats.get(ativo, {"qty": 0.0, "avg_price": 0.0, "total_cost": 0.0})
        qtd_atual = stats["qty"]
        
        # No balance and no ideal config? Skip.
        if qtd_atual <= 0 and alvo_pct <= 0:
            continue
            
        preco_atual = get_crypto_price(ativo, "USDT")
        valor_usd = qtd_atual * preco_atual
        patrimonio_atual_usd += valor_usd

        # Calculate PnL for this asset
        pnl_usd = valor_usd - stats["total_cost"]
        pnl_pct = ((preco_atual / stats["avg_price"]) - 1) * 100 if stats["avg_price"] > 0 else 0

        distribution.append({
            "name": ativo,
            "value": valor_usd,
            "quantidade": qtd_atual,
            "preco_atual": preco_atual,
            "preco_medio": stats["avg_price"],
            "total_cost": stats["total_cost"],
            "pnl_usd": pnl_usd,
            "pnl_pct": pnl_pct,
            "alvo_ideal_pct": alvo_pct,
            "real_atual_pct": 0.0,
            "status": "Ideal"
        })

    # 4. Calculate distributions and gaps
    final_dist = []
    for item in distribution:
        pct_real = (item["value"] / patrimonio_atual_usd * 100) if patrimonio_atual_usd > 0 else 0.0
        gap = pct_real - item["alvo_ideal_pct"]
        
        status = "Ideal"
        if gap < -2.0: status = "Underexposed"
        if gap > 2.0: status = "Overexposed"
            
        item["real_atual_pct"] = pct_real
        item["gap"] = gap
        item["status"] = status
        
        # Include if has value OR is in ideal config
        if item["value"] > 0 or item["alvo_ideal_pct"] > 0:
            final_dist.append(item)

    # 5. Sort final distribution by value
    final_dist.sort(key=lambda x: x["value"], reverse=True)

    # 6. Calculate Period PnL if applicable
    period_pnl_usd = 0.0
    period_pnl_pct = 0.0
    if period_start_value is not None:
        period_pnl_usd = patrimonio_atual_usd - period_start_value
        period_pnl_pct = ((patrimonio_atual_usd / period_start_value) - 1) * 100 if period_start_value > 0 else 0
    else:
        period_pnl_usd = patrimonio_atual_usd - total_invested_net
        period_pnl_pct = ((patrimonio_atual_usd / total_invested_net) - 1) * 100 if total_invested_net > 0 else 0

    return {
        "total_invested": total_invested_net,
        "patrimonio_atual_usd": patrimonio_atual_usd,
        "total_pnl_usd": patrimonio_atual_usd - total_invested_net,
        "total_pnl_pct": ((patrimonio_atual_usd / total_invested_net) - 1) * 100 if total_invested_net > 0 else 0,
        "period_pnl_usd": period_pnl_usd,
        "period_pnl_pct": period_pnl_pct,
        "asset_count": len(final_dist),
        "distribution": final_dist,
        "recent_holds": sorted(transactions, key=lambda x: x.get("data", ""), reverse=True)[:5]
    }

def get_hodler_history(user_id: str):
    query = db.collection("holds_transactions").where(filter=FieldFilter("user_id", "==", user_id)).stream()
    transactions = []
    for doc in query:
        t_dict = doc.to_dict()
        t_dict["id"] = doc.id
        transactions.append(t_dict)
    
    transactions.sort(key=lambda x: x.get("data", ""), reverse=True)
    return transactions

def save_hold(user_id: str, hold_data: dict):
    hold_data["user_id"] = user_id
    _, doc_ref = db.collection("holds_transactions").add(hold_data)
    return doc_ref.id

def get_portfolio_history(user_id: str, days: Optional[int] = None):
    """
    Busca o histórico de snapshots para o gráfico de evolução com filtro de tempo.
    """
    from datetime import datetime, timedelta, timezone
    
    query = db.collection("holds_portfolio_history").where(filter=FieldFilter("user_id", "==", user_id))
    
    if days is not None:
        target_date = (datetime.now(timezone.utc) - timedelta(days=days)).strftime("%Y-%m-%d")
        query = query.where(filter=FieldFilter("data", ">=", target_date))
        
    history = []
    for doc in query.stream():
        history.append(doc.to_dict())
    
    history.sort(key=lambda x: x.get("data", ""))
    return history

def create_portfolio_snapshot(user_id: str):
    """
    Calcula o patrimônio total e salva um snapshot na coleção holds_portfolio_history.
    Portado do legacy salvar_portfolio_snapshot_firebase.
    """
    from datetime import datetime, timezone
    
    portfolio = get_hodler_portfolio(user_id)
    btc_price = get_crypto_price("BTC", "USDT")
    
    now = datetime.now(timezone.utc)
    data_hoje = now.strftime("%Y-%m-%d")
    
    snapshot_payload = {
        "user_id": user_id,
        "data": data_hoje,
        "patrimonio_usd": float(portfolio["patrimonio_atual_usd"]),
        "btc_price": float(btc_price),
        "timestamp": now.isoformat()
    }
    
    # Salvar na coleção holds_portfolio_history
    # O doc_id será user_id + data para garantir um único registro por dia por usuário
    doc_id = f"{user_id}_{data_hoje}"
    db.collection("holds_portfolio_history").document(doc_id).set(snapshot_payload)
    
    return snapshot_payload
