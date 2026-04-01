import firebase_admin
from firebase_admin import credentials, firestore, auth as admin_auth
import pyrebase
import os
import secrets
from google.cloud.firestore_v1.base_query import FieldFilter
from app.core.config import settings

# --- 1. ADMIN SDK ---
# Note: In a production server, you'd likely use environment variables or a path to the JSON.
# We'll try to find the serviceAccountKey.json relative to the root or via env.
if not firebase_admin._apps:
    service_account_path = os.path.join(os.getcwd(), settings.FIREBASE_SERVICE_ACCOUNT_PATH)
    if os.path.exists(service_account_path):
        cred = credentials.Certificate(service_account_path)
        firebase_admin.initialize_app(cred)
    else:
        # Fallback to default credentials if path doesn't exist (e.g. injected via environment)
        try:
            firebase_admin.initialize_app()
        except Exception as e:
            print(f"Warning: Could not initialize Firebase Admin: {e}")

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

def criar_usuario_convite(email: str, nome: str = ""):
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

def enviar_email_redefinicao(email: str):
    auth.send_password_reset_email(email)

def salvar_sub_account_firebase(user_id, account_dict):
    account_dict["user_id"] = user_id
    _, doc_ref = db.collection("sub_accounts").add(account_dict)
    return doc_ref.id

def buscar_sub_accounts_firebase(user_id):
    accounts_ref = db.collection("sub_accounts").where(filter=FieldFilter("user_id", "==", user_id)).stream()
    accounts_list = []
    for doc in accounts_ref:
        a_dict = doc.to_dict()
        a_dict["id"] = doc.id
        accounts_list.append(a_dict)
    return accounts_list

def atualizar_sub_account_firebase(account_id, account_dict):
    db.collection("sub_accounts").document(account_id).update(account_dict)

def deletar_sub_account_firebase(account_id):
    db.collection("sub_accounts").document(account_id).delete()

def salvar_trade_firebase(user_id, dados_dict):
    dados_dict["user_id"] = user_id
    db.collection("trades").add(dados_dict)

def buscar_trades_firebase(user_id, sub_account_id=None):
    query = db.collection("trades").where(filter=FieldFilter("user_id", "==", user_id))
    if sub_account_id:
        query = query.where(filter=FieldFilter("conta_id", "==", sub_account_id))
        
    trades_ref = query.stream()
    trades_list = []
    for doc in trades_ref:
        t_dict = doc.to_dict()
        t_dict["id"] = doc.id
        trades_list.append(t_dict)
    return trades_list

def atualizar_trade_firebase(trade_id, dados_dict):
    db.collection("trades").document(trade_id).update(dados_dict)

def deletar_trade_firebase(trade_id):
    db.collection("trades").document(trade_id).delete()

def salvar_config_firebase(user_id, config_dict):
    db.collection("users_config").document(user_id).set(config_dict, merge=True)

def buscar_config_firebase(user_id):
    doc_ref = db.collection("users_config").document(user_id)
    doc = doc_ref.get()
    if doc.exists:
        return doc.to_dict()
    return None

def verificar_saldo_creditos(user_id):
    if not user_id:
        return 0
    doc_ref = db.collection("users_config").document(user_id)
    doc = doc_ref.get()
    saldo = 10
    if doc.exists:
        dados = doc.to_dict()
        saldo = int(dados.get("credits", 10))
    else:
        doc_ref.set({"credits": saldo}, merge=True)
    return saldo

def consumir_saldo_creditos(user_id, quantidade=1):
    doc_ref = db.collection("users_config").document(user_id)
    doc_ref.set({"credits": firestore.Increment(-quantidade)}, merge=True)

def update_trade(trade_id, **kwargs):
    """Auxiliary function for updates"""
    db.collection("trades").document(trade_id).update(kwargs)
