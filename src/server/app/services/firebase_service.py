import firebase_admin
from firebase_admin import credentials, firestore, auth as admin_auth
import pyrebase
import os
import secrets
from google.cloud.firestore_v1.base_query import FieldFilter
from app.core.config import settings

# --- 1. ADMIN SDK ---
if not firebase_admin._apps:
    service_account_filename = settings.FIREBASE_SERVICE_ACCOUNT_PATH
    # Robustly find serviceAccountKey.json by looking at CWD and parents
    current_search_path = os.getcwd()
    found_path = None
    
    # Check current directory and up to 3 levels up
    for _ in range(4):
        test_path = os.path.join(current_search_path, service_account_filename)
        if os.path.exists(test_path):
            found_path = test_path
            break
        current_search_path = os.path.dirname(current_search_path)
    
    if found_path:
        print(f"Found Firebase Service Account at: {found_path}")
        cred = credentials.Certificate(found_path)
        firebase_admin.initialize_app(cred)
    else:
        try:
            print("Warning: serviceAccountKey.json not found, falling back to default initialization.")
            firebase_admin.initialize_app()
        except Exception as e:
            print(f"Critical: Could not initialize Firebase Admin: {e}")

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
    account_dict["user_id"] = user_id
    _, doc_ref = db.collection("sub_accounts").add(account_dict)
    return doc_ref.id

def get_sub_accounts(user_id):
    accounts_ref = db.collection("sub_accounts").where(filter=FieldFilter("user_id", "==", user_id)).stream()
    accounts_list = []
    for doc in accounts_ref:
        a_dict = doc.to_dict()
        a_dict["id"] = doc.id
        accounts_list.append(a_dict)
    return accounts_list

def update_sub_account(account_id, account_dict):
    db.collection("sub_accounts").document(account_id).update(account_dict)

def delete_sub_account(account_id):
    db.collection("sub_accounts").document(account_id).delete()

def save_trade(user_id, dados_dict):
    dados_dict["user_id"] = user_id
    db.collection("trades").add(dados_dict)

def get_trades(user_id, sub_account_id=None):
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

def update_trade(trade_id, **kwargs):
    """Auxiliary function for updates"""
    db.collection("trades").document(trade_id).update(kwargs)

def delete_trade(trade_id):
    db.collection("trades").document(trade_id).delete()

def save_user_config(user_id, config_dict):
    db.collection("users_config").document(user_id).set(config_dict, merge=True)

def get_user_config(user_id):
    doc_ref = db.collection("users_config").document(user_id)
    doc = doc_ref.get()
    if doc.exists:
        return doc.to_dict()
    return None

def get_credit_balance(user_id):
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

def consume_credits(user_id, quantidade=1):
    doc_ref = db.collection("users_config").document(user_id)
    doc_ref.set({"credits": firestore.Increment(-quantidade)}, merge=True)
