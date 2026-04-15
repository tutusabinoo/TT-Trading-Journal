from app.services.firebase_service import db
from google.cloud.firestore_v1.base_query import FieldFilter
from app.services.price_service import get_crypto_price

def get_hodler_portfolio(user_id: str):
    # 1. Fetch Configs (Alvo Ideal)
    doc_ref = db.collection("holds_config").document(user_id)
    doc = doc_ref.get()
    ativos_ideal = {}
    if doc.exists:
        ativos_ideal = doc.to_dict().get("ativos", {})

    # 2. Fetch Transactions
    query = db.collection("holds_transactions").where(filter=FieldFilter("user_id", "==", user_id)).stream()
    df_trans = []
    
    saldos = {} # Quantidades acumuladas
    total_invested_nominial = 0.0

    for trans_doc in query:
        t = trans_doc.to_dict()
        t["id"] = trans_doc.id
        df_trans.append(t)
        
        ativo = t.get("ativo", "")
        qtd = float(t.get("quantidade", 0))
        valor_investido = float(t.get("valor_investido", 0))
        
        # Pode ser negativo se for venda (se os dados suportarem)
        saldos[ativo] = saldos.get(ativo, 0.0) + qtd
        total_invested_nominial += valor_investido

    df_trans.sort(key=lambda x: x.get("data", ""), reverse=True)

    # 3. Calculate Real Time Portfolio
    patrimonio_atual_usd = 0.0
    distribution = []
    
    # Iterate over ideal assets and those we actually hold
    all_assets = set(list(ativos_ideal.keys()) + list(saldos.keys()))

    for ativo in all_assets:
        alvo_pct = float(ativos_ideal.get(ativo, 0.0))
        qtd_atual = float(saldos.get(ativo, 0.0))
        
        if qtd_atual == 0 and alvo_pct == 0:
            continue
            
        preco_atual = get_crypto_price(ativo, "USDT")
        valor_usd = qtd_atual * preco_atual
        patrimonio_atual_usd += valor_usd

        distribution.append({
            "name": ativo,
            "value": valor_usd,
            "quantidade": qtd_atual,
            "preco_atual": preco_atual,
            "alvo_ideal_pct": alvo_pct,
            "real_atual_pct": 0.0, # Will fill after total sum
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
        
        if item["value"] > 0:
            final_dist.append(item)

    # 5. Sort final distribution by value
    final_dist.sort(key=lambda x: x["value"], reverse=True)

    return {
        "total_invested": total_invested_nominial, # Valor histórico nominal inserido
        "patrimonio_atual_usd": patrimonio_atual_usd, # Valor em tempo real
        "asset_count": len(final_dist),
        "distribution": final_dist,
        "recent_holds": df_trans[:5]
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
