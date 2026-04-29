import firebase_admin
from firebase_admin import credentials, firestore, auth as admin_auth
import pyrebase
import os
import secrets
from google.cloud.firestore_v1.base_query import FieldFilter
from app.core.config import settings

# Monkeypatch para Bypass temporário de validação SSL no ambiente local
import ssl
try:
    _create_unverified_https_context = ssl._create_unverified_context
except AttributeError:
    pass
else:
    ssl._create_default_https_context = _create_unverified_https_context


# --- 1. ADMIN SDK ---
if not firebase_admin._apps:
    service_account_filename = settings.FIREBASE_SERVICE_ACCOUNT_PATH
    
    # Lista de locais para buscar o arquivo de credenciais
    search_locations = [
        service_account_filename, # Caminho direto (env ou default)
        os.path.join(os.getcwd(), service_account_filename),
        os.path.join(os.path.dirname(os.getcwd()), service_account_filename), # 1 nível acima do CWD
        os.path.join(os.path.dirname(os.path.dirname(os.getcwd())), service_account_filename), # 2 níveis acima do CWD
        os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "..", service_account_filename) # Raiz a partir do arquivo
    ]
    
    found_path = None
    for path in search_locations:
        if path and os.path.exists(path):
            found_path = os.path.abspath(path)
            break
            
    if found_path:
        print(f"Firebase Service Account encontrado em: {found_path}")
        cred = credentials.Certificate(found_path)
        firebase_admin.initialize_app(cred)
    else:
        try:
            print("Aviso: serviceAccountKey.json nao encontrado. Tentando inicializacao padrao.")
            firebase_admin.initialize_app()
        except Exception as e:
            print(f"Erro Critico: Nao foi possivel inicializar Firebase Admin: {e}")

db = firestore.client()

# --- 2. PYREBASE (Client SDK) ---
firebase_config = {
    "apiKey": settings.FIREBASE_API_KEY,
    "authDomain": settings.FIREBASE_AUTH_DOMAIN,
    "projectId": settings.FIREBASE_PROJECT_ID,
    "storageBucket": settings.FIREBASE_STORAGE_BUCKET,
    "messagingSenderId": settings.FIREBASE_SENDER_ID,
    "appId": settings.FIREBASE_APP_ID,
    "databaseURL": "" 
}

firebase = pyrebase.initialize_app(firebase_config)
auth = firebase.auth()

# --- 3. CRUD FUNCTIONS ---

def create_user_invite(email: str, nome: str = ""):
    senha_provisoria = secrets.token_urlsafe(12)
    user_record = admin_auth.create_user(
        email=email,
        password=senha_provisoria
    )
    db.collection("users_config").document(user_record.uid).set({
        "email": email,
        "nome": nome,
        "share_with_mentors": False
    }, merge=True)
    return user_record

def send_password_reset_email(email: str):
    auth.send_password_reset_email(email)

def save_sub_account(user_id, account_dict):
    # Salva na coleção principal com user_id (Padrão Streamlit legidado)
    account_dict["user_id"] = user_id
    _, doc_ref = db.collection("sub_accounts").add(account_dict)
    return doc_ref.id

def get_sub_accounts(user_id):
    # Busca na coleção principal filtrando por user_id
    accounts_ref = db.collection("sub_accounts").where(filter=FieldFilter("user_id", "==", user_id)).stream()
    accounts_list = []
    for doc in accounts_ref:
        a_dict = doc.to_dict()
        a_dict["id"] = doc.id
        # Compatibilidade: se não tem tamanho_banca_usd mas tem valor_risco_usd,
        # podemos tentar inferir ou apenas garantir que o campo existe.
        if "tamanho_banca_usd" not in a_dict and "valor_risco_usd" in a_dict:
            # Se o risco_pct for 1%, a banca é 100 * valor_risco
            risco = a_dict.get("risco_pct", 1.0)
            if risco > 0:
                a_dict["tamanho_banca_usd"] = (a_dict["valor_risco_usd"] * 100) / risco
            else:
                a_dict["tamanho_banca_usd"] = a_dict["valor_risco_usd"]
        
        accounts_list.append(a_dict)
    return accounts_list

def update_sub_account(user_id, account_id, account_dict):
    db.collection("sub_accounts").document(account_id).update(account_dict)

def delete_sub_account(user_id, account_id):
    db.collection("sub_accounts").document(account_id).delete()

def save_trade(user_id, dados_dict):
    db.collection("users").document(user_id).collection("trades").add(dados_dict)

def get_trades(user_id, sub_account_id=None):
    query = db.collection("users").document(user_id).collection("trades")
    
    if sub_account_id:
        query = query.where(filter=FieldFilter("conta_id", "==", sub_account_id))
        
    trades_ref = query.order_by("data", direction=firestore.Query.DESCENDING).stream()
    trades_list = []
    for doc in trades_ref:
        t_dict = doc.to_dict()
        t_dict["id"] = doc.id
        trades_list.append(t_dict)
    return trades_list

def update_trade(user_id, trade_id, **kwargs):
    """Auxiliary function for updates"""
    db.collection("users").document(user_id).collection("trades").document(trade_id).update(kwargs)

def delete_trade(user_id, trade_id):
    db.collection("users").document(user_id).collection("trades").document(trade_id).delete()

def save_user_config(user_id, config_dict):
    db.collection("users_config").document(user_id).set(config_dict, merge=True)

def get_user_config(user_id):
    doc_ref = db.collection("users_config").document(user_id)
    doc = doc_ref.get()
    if doc.exists:
        return doc.to_dict()
    return None

from datetime import datetime, timezone

def get_credit_balance(user_id):
    if not user_id:
        return 0
    doc_ref = db.collection("users_config").document(user_id)
    doc = doc_ref.get()
    
    today_utc = datetime.now(timezone.utc).date()
    default_credits = 10
    
    if doc.exists:
        dados = doc.to_dict()
        last_usage_val = dados.get("last_usage_date")
        
        last_usage_date = None
        if last_usage_val:
            try:
                if hasattr(last_usage_val, "date"):
                    last_usage_date = last_usage_val.date()
                else:
                    last_usage_date = datetime.strptime(str(last_usage_val)[:10], "%Y-%m-%d").date()
            except Exception:
                last_usage_date = None
        
        if last_usage_date is None or today_utc > last_usage_date:
            # Novo dia, resetar créditos preservando saldo se for maior que 10
            current_credits = int(dados.get("credits", 0))
            new_credits = max(current_credits, default_credits)
            
            doc_ref.set({
                "credits": new_credits,
                "last_usage_date": datetime.combine(today_utc, datetime.min.time(), tzinfo=timezone.utc)
            }, merge=True)
            return new_credits
        
        return int(dados.get("credits", default_credits))
    else:
        # Criar config inicial
        doc_ref.set({
            "credits": default_credits,
            "last_usage_date": datetime.combine(today_utc, datetime.min.time(), tzinfo=timezone.utc)
        }, merge=True)
        return default_credits

def consume_credits(user_id, quantidade=1):
    doc_ref = db.collection("users_config").document(user_id)
    doc_ref.set({"credits": firestore.Increment(-quantidade)}, merge=True)

def salvar_mensagem_mentor_firebase(user_id, role, content):
    """Salva uma mensagem do chat do Mentor IA para o usuário."""
    from datetime import datetime, timezone
    dados = {
        "user_id": user_id,
        "role": role,
        "content": content,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
    db.collection("mentor_chat_history").add(dados)
