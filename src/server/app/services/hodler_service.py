from app.services.firebase_service import db
from google.cloud.firestore_v1.base_query import FieldFilter

def get_hodler_portfolio(user_id: str):
    holds_ref = db.collection("holds").where(filter=FieldFilter("user_id", "==", user_id)).stream()
    holds_list = []
    
    total_invested = 0
    assets = {}

    for doc in holds_ref:
        h = doc.to_dict()
        h["id"] = doc.id
        holds_list.append(h)
        
        asset = h.get("ativo", "UNKNOWN")
        valor = float(h.get("valor_investido", 0))
        total_invested += valor
        
        if asset in assets:
            assets[asset] += valor
        else:
            assets[asset] = valor

    # Prepare distribution for chart
    distribution = []
    for asset, valor in assets.items():
        distribution.append({
            "name": asset,
            "value": valor,
            "percentage": (valor / total_invested * 100) if total_invested > 0 else 0
        })

    return {
        "total_invested": total_invested,
        "asset_count": len(assets),
        "distribution": distribution,
        "recent_holds": holds_list[:5]
    }

def get_hodler_history(user_id: str):
    holds_ref = db.collection("holds").where(filter=FieldFilter("user_id", "==", user_id)).stream()
    holds = []
    for doc in holds_ref:
        h = doc.to_dict()
        h["id"] = doc.id
        holds.append(h)
    
    # Sort by date
    holds.sort(key=lambda x: x.get('data', ''), reverse=True)
    return holds

def save_hold(user_id: str, hold_data: dict):
    hold_data["user_id"] = user_id
    _, doc_ref = db.collection("holds").add(hold_data)
    return doc_ref.id
