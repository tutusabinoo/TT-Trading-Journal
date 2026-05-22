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
    print(f"DEBUG FIREBASE: Usuario criado via convite: {email} (UID: {user_record.uid})")
    db.collection("users_config").document(user_record.uid).set({
        "email": email,
        "nome": nome,
        "share_with_mentors": False
    }, merge=True)
    return user_record

def send_password_reset_email(email: str):
    print(f"DEBUG FIREBASE: Solicitando envio de e-mail de reset de senha para {email}...")
    try:
        # Verificando transporte (API KEY)
        if not settings.FIREBASE_API_KEY:
            print("ERRO TRANSPORTE: FIREBASE_API_KEY nao encontrada no config.py!")
            return
        
        response = auth.send_password_reset_email(email)
        print(f"DEBUG FIREBASE: Resposta do Client SDK (Google): {response}")
        return response
    except Exception as e:
        print(f"ERRO CRITICO TRANSPORTE: Falha ao solicitar e-mail ao Google: {str(e)}")
        # Se houver erro de API Key invalida ou SMTP nao configurado, aparecera aqui
        raise e

def generate_invite_link(email: str):
    """Gera um link de convite (reset de senha) manualmente para depuração."""
    link = admin_auth.generate_password_reset_link(email)
    print(f"DEBUG FIREBASE: Link de convite manual gerado para {email}: {link}")
    return link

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
        
    try:
        trades_ref = query.order_by("data", direction=firestore.Query.DESCENDING).stream()
        trades_list = []
        for doc in trades_ref:
            t_dict = doc.to_dict()
            t_dict["id"] = doc.id
            trades_list.append(t_dict)
        return trades_list
    except Exception as e:
        print(f"ERRO AO BUSCAR TRADES (Firestore): {e}")
        if "index" in str(e).lower():
            print("DICA: Esta consulta requer um índice no Firestore. Verifique o link no log acima ou crie um índice para 'conta_id' (ASC) e 'data' (DESC).")
        return []

def check_trade_exists(user_id, sub_account_id, exec_id):
    """Verifica se um trade com este exec_id já foi importado."""
    query = db.collection("users").document(user_id).collection("trades")\
              .where(filter=FieldFilter("conta_id", "==", sub_account_id))\
              .where(filter=FieldFilter("exec_id", "==", exec_id))\
              .limit(1).get()
    return len(query) > 0

def check_csv_trade_exists(user_id, sub_account_id, data, ativo, pnl_usd):
    """Verifica se um trade com a mesma data, ativo e PnL aproximado já existe para a subconta."""
    query = db.collection("users").document(user_id).collection("trades")\
              .where(filter=FieldFilter("conta_id", "==", sub_account_id))\
              .where(filter=FieldFilter("ativo", "==", ativo))\
              .where(filter=FieldFilter("data", "==", data))\
              .get()
    
    for doc in query:
        trade_data = doc.to_dict()
        db_pnl = float(trade_data.get("pnl_usd", 0.0))
        if abs(db_pnl - pnl_usd) < 0.001:
            return True
    return False

def save_api_credentials(user_id, creds_dict):
    """Salva credenciais de API externas (Bybit, OKX, etc)."""
    creds_dict["user_id"] = user_id
    creds_dict["updated_at"] = firestore.SERVER_TIMESTAMP
    
    # Se já existir uma credencial com o mesmo alias para este usuário, atualiza
    alias = creds_dict.get("alias", "Default")
    existing = db.collection("api_credentials")\
                 .where(filter=FieldFilter("user_id", "==", user_id))\
                 .where(filter=FieldFilter("alias", "==", alias))\
                 .limit(1).get()
    
    if existing:
        db.collection("api_credentials").document(existing[0].id).update(creds_dict)
        return existing[0].id
    else:
        _, doc_ref = db.collection("api_credentials").add(creds_dict)
        return doc_ref.id

def get_api_credentials(user_id, alias=None):
    """Busca credenciais de API vinculadas ao usuário."""
    query = db.collection("api_credentials").where(filter=FieldFilter("user_id", "==", user_id))
    if alias:
        query = query.where(filter=FieldFilter("alias", "==", alias))
    
    creds_ref = query.stream()
    return [{**doc.to_dict(), "id": doc.id} for doc in creds_ref]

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

def salvar_mensagem_mentor_firebase(user_id, role, content, has_image=False):
    """Salva uma mensagem do chat do Mentor IA para o usuário."""
    from datetime import datetime, timezone
    dados = {
        "user_id": user_id,
        "role": role,
        "content": content,
        "has_image": has_image,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
    db.collection("mentor_chat_history").add(dados)

def conceder_acesso_mentor(email: str):
    """Define um usuário existente como administrador (Mentor) usando Admin SDK."""
    try:
        user_record = admin_auth.get_user_by_email(email)
        db.collection("users_config").document(user_record.uid).set({
            "is_adm": True,
            "email": email
        }, merge=True)
        return True, "Acesso de Mentor concedido com sucesso."
    except Exception as e:
        return False, str(e)

def remover_acesso_mentor(email: str):
    """Remove a flag de administrador de um usuário no Firestore."""
    try:
        user_record = admin_auth.get_user_by_email(email)
        db.collection("users_config").document(user_record.uid).set({
            "is_adm": False
        }, merge=True)
        return True, f"Acesso revogado de {email}."
    except Exception as e:
        return False, str(e)

def buscar_mentores() -> list:
    """Busca usuários que possuem a tag is_adm: True."""
    query = db.collection("users_config").where(filter=FieldFilter("is_adm", "==", True)).stream()
    mentores = []
    for doc in query:
        dados = doc.to_dict()
        if "email" in dados:
            mentores.append({
                "email": dados.get("email"),
                "nome": dados.get("nome", "")
            })
    return mentores

def get_shared_mentees() -> list:
    """Retorna todos os usuários que aceitam compartilhar trades."""
    query = db.collection("users_config").where(filter=FieldFilter("share_with_mentors", "==", True)).stream()
    alunos = []
    for doc in query:
        dados = doc.to_dict()
        if "email" in dados:
            alunos.append({
                "user_id": doc.id, 
                "email": dados["email"],
                "nome": dados.get("nome", "")
            })
    return alunos

def get_mentee_trades(mentee_id: str, start_date: str = None, end_date: str = None) -> list:
    """Busca e consolida trades de TODAS as contas do aluno, com suporte a filtro de data."""
    # 1. Mapear Riscos
    accounts_ref = db.collection("users").document(mentee_id).collection("accounts").stream()
    risk_map = {}
    
    all_accounts = []
    for doc in accounts_ref:
        a_dict = doc.to_dict()
        a_dict["id"] = doc.id
        all_accounts.append(a_dict)
        
    if not all_accounts:
        all_accounts = get_sub_accounts(mentee_id)

    for acc in all_accounts:
        banca = float(acc.get("tamanho_banca_usd", 0) or acc.get("banca", 0))
        risco_pct = float(acc.get("risco_pct", 0) or acc.get("risco", 1.0))
        valor_risco = (banca * risco_pct) / 100.0
        if valor_risco == 0:
            valor_risco = float(acc.get("valor_risco_usd", 0))
        if valor_risco < 5:
            valor_risco = 10.0
        risk_map[acc["id"]] = valor_risco

    # 2. Buscar TODOS os trades do aluno (Filtro de Data Opcional)
    query = db.collection("users").document(mentee_id).collection("trades")
    
    # Nota: Filtros de data no Firestore exigem indexação se combinados com order_by.
    # Por segurança e flexibilidade, aplicamos o filtro de data no processamento se necessário,
    # ou usamos query.where se confiarmos na indexação.
    if start_date:
        query = query.where(filter=FieldFilter("data", ">=", start_date))
    if end_date:
        query = query.where(filter=FieldFilter("data", "<=", end_date))
        
    trades_ref = query.order_by("data", direction=firestore.Query.DESCENDING).stream()
    
    trades_list = []
    for doc in trades_ref:
        t_dict = doc.to_dict()
        conta_id = t_dict.get("conta_id")
        valor_risco = risk_map.get(conta_id, 10.0)
        
        pnl_bruto = float(t_dict.get("pnl_bruto", t_dict.get("lucro_bruto", 0)))
        taxas = float(t_dict.get("taxas_fees", t_dict.get("taxas", 0)))
        
        calc_r = (pnl_bruto - taxas) / valor_risco
        if calc_r > 20.0: calc_r = 20.0
        elif calc_r < -5.0: calc_r = -5.0
        
        t_dict["pnl_r"] = calc_r
        t_dict["resultado_r"] = calc_r
        
        financial_fields = [
            "lucro_bruto", "taxas", "lucro_liquido", "tamanho_conta", 
            "risco_valor", "valor_final", "pnl_usd", "valor_risco_usd",
            "pnl_bruto", "taxas_fees", "resultado_financeiro"
        ]
        filtered_dict = {k: v for k, v in t_dict.items() if k not in financial_fields}
        filtered_dict["id"] = doc.id
        trades_list.append(filtered_dict)
        
    return trades_list

def get_mentee_summary(mentee_id: str, start_date: str = None, end_date: str = None) -> dict:
    """Calcula estatísticas agregadas consolidadas de um mentorado com filtro de data."""
    import pandas as pd
    from app.core.calculator import (
        calculate_win_rate, calculate_profit_factor, 
        calculate_expectancy, calculate_liquid_assertiveness,
        calculate_meta_progression
    )
    
    trades = get_mentee_trades(mentee_id, start_date, end_date)
    if not trades:
        return {
            "win_rate": 0, "profit_factor": 0, "expectancy": 0,
            "total_r": 0, "total_trades": 0, "liquid_win_rate": 0
        }
    
    df = pd.DataFrame(trades)
    
    return {
        "win_rate": calculate_win_rate(df) or 0,
        "profit_factor": calculate_profit_factor(df) or 0,
        "expectancy": calculate_expectancy(df) or 0,
        "total_r": df["resultado_r"].sum() if "resultado_r" in df.columns else 0,
        "liquid_win_rate": calculate_liquid_assertiveness(df) or 0,
        "meta_2_0": calculate_meta_progression(df),
        "total_trades": len(trades)
    }

def compute_valor_risco_usd(tamanho_banca_usd: float, risco_pct: float) -> float:
    return tamanho_banca_usd * (risco_pct / 100.0)
