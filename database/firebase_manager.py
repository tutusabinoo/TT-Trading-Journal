import firebase_admin
from firebase_admin import credentials, firestore
import pyrebase
import os
import secrets
import streamlit as st
from dotenv import load_dotenv
from google.cloud.firestore_v1.base_query import FieldFilter

load_dotenv(override=True)

# --- 1. ADMIN SDK (Para o Backend mexer no banco e gerenciar Usuários) ---
if not firebase_admin._apps:
    try:
        # Tenta carregar do st.secrets (Streamlit Cloud)
        cred_dict = dict(st.secrets["firebase_admin"])
        cred = credentials.Certificate(cred_dict)
    except Exception:
        # Fallback para ambiente local (arquivo físico)
        cred = credentials.Certificate("serviceAccountKey.json") 
        
    firebase_admin.initialize_app(cred)

db = firestore.client()

# --- 2. PYREBASE (Para o Usuário fazer Login/Cadastro) ---
try:
    # Tenta carregar as variáveis de ambiente normais pelo st.secrets
    firebase_config = {
        "apiKey": st.secrets["FIREBASE_API_KEY"],
        "authDomain": st.secrets["FIREBASE_AUTH_DOMAIN"],
        "projectId": st.secrets["FIREBASE_PROJECT_ID"],
        "storageBucket": st.secrets["FIREBASE_STORAGE_BUCKET"],
        "messagingSenderId": st.secrets["FIREBASE_SENDER_ID"],
        "appId": st.secrets["FIREBASE_APP_ID"],
        "databaseURL": "" 
    }
except Exception:
    # Fallback para ambiente local (.env)
    firebase_config = {
        "apiKey": os.getenv("FIREBASE_API_KEY"),
        "authDomain": os.getenv("FIREBASE_AUTH_DOMAIN"),
        "projectId": os.getenv("FIREBASE_PROJECT_ID"),
        "storageBucket": os.getenv("FIREBASE_STORAGE_BUCKET"),
        "messagingSenderId": os.getenv("FIREBASE_SENDER_ID"),
        "appId": os.getenv("FIREBASE_APP_ID"),
        "databaseURL": "" 
    }

firebase = pyrebase.initialize_app(firebase_config)
auth = firebase.auth()

# --- 2.1 MÉTODOS DE ACESSO E CONVITES ---
def criar_usuario_convite(email: str, nome: str = ""):
    """Admin cria usuário gerando senha forte provisória sem logar via Client SDK"""
    from firebase_admin import auth as admin_auth
    senha_provisoria = secrets.token_urlsafe(12)
    user_record = admin_auth.create_user(
        email=email,
        password=senha_provisoria
    )
    # Sempre criar o documento em users_config para já ter o e-mail ou nome salvo
    db.collection("users_config").document(user_record.uid).set({
        "email": email,
        "nome": nome,
        "share_with_mentors": False
    }, merge=True)
    return user_record

def enviar_email_redefinicao(email: str):
    """Envia o e-mail oficial do Firebase para alteração de senha (forgot password)"""
    auth.send_password_reset_email(email)

# --- 3. FUNÇÕES DE APOIO CRUDS ---
def salvar_sub_account_firebase(user_id, account_dict):
    """Cria uma sub-conta (ex: Mesa Proprietária, Conta Pessoal) e retorna o ID."""
    account_dict["user_id"] = user_id
    _, doc_ref = db.collection("sub_accounts").add(account_dict)
    return doc_ref.id

def buscar_sub_accounts_firebase(user_id):
    """Busca todas as sub-contas de um usuário e injeta o ID."""
    accounts_ref = db.collection("sub_accounts").where(filter=FieldFilter("user_id", "==", user_id)).stream()
    accounts_list = []
    for doc in accounts_ref:
        a_dict = doc.to_dict()
        a_dict["id"] = doc.id
        accounts_list.append(a_dict)
    return accounts_list

def atualizar_sub_account_firebase(account_id, account_dict):
    """Atualiza as configurações de uma sub-conta."""
    db.collection("sub_accounts").document(account_id).update(account_dict)

def deletar_sub_account_firebase(account_id):
    """Exclui uma sub-conta."""
    db.collection("sub_accounts").document(account_id).delete()

def salvar_trade_firebase(user_id, dados_dict):
    """Salva um novo trade vinculado à sub_conta dentro da subcoleção do usuário (/users/{uid}/trades)"""
    dados_dict["user_id"] = user_id
    db.collection("users").document(user_id).collection("trades").add(dados_dict)

def buscar_trades_firebase(user_id, sub_account_id=None):
    """Busca os trades da subcoleção do usuário logado. Se sub_account_id for fornecido, filtra por ele."""
    query = db.collection("users").document(user_id).collection("trades")
    if sub_account_id:
        query = query.where(filter=FieldFilter("conta_id", "==", sub_account_id))
        
    trades_ref = query.stream()
    trades_list = []
    for doc in trades_ref:
        t_dict = doc.to_dict()
        t_dict["id"] = doc.id
        trades_list.append(t_dict)
    return trades_list

def atualizar_trade_firebase(user_id, trade_id, dados_dict):
    """Atualiza um trade existente na subcoleção do usuário"""
    db.collection("users").document(user_id).collection("trades").document(trade_id).update(dados_dict)

def deletar_trade_firebase(user_id, trade_id):
    """Exclui um trade específico da subcoleção do usuário"""
    db.collection("users").document(user_id).collection("trades").document(trade_id).delete()

def salvar_config_firebase(user_id, config_dict):
    """Salva ou atualiza as configurações globais do usuário (Ex: Banca e Risco)"""
    db.collection("users_config").document(user_id).set(config_dict, merge=True)

def buscar_config_firebase(user_id):
    """Busca as configurações do usuário"""
    doc_ref = db.collection("users_config").document(user_id)
    doc = doc_ref.get()
    if doc.exists:
        return doc.to_dict()
    return None

def salvar_perfil_usuario(user_id, email, share_with_mentors):
    """Atualiza o perfil básico do usuário."""
    db.collection("users_config").document(user_id).set({
        "email": email,
        "share_with_mentors": share_with_mentors
    }, merge=True)

def buscar_alunos_compartilhados():
    """Retorna todos os IDs e E-mails dos usuários que aceitam compartilhar trades."""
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

def conceder_acesso_mentor(email: str):
    """Define um usuário existente como administrador (Mentor) usando Admin SDK."""
    from firebase_admin import auth as admin_auth
    try:
        user_record = admin_auth.get_user_by_email(email)
        db.collection("users_config").document(user_record.uid).set({
            "is_adm": True,
            "email": email # Garante que o email está salvo
        }, merge=True)
        return True, "Acesso de Mentor concedido com sucesso."
    except admin_auth.UserNotFoundError:
        return False, "Usuário não encontrado. Peça para ele criar uma conta ou envie um convite primeiro."
    except Exception as e:
        return False, str(e)

def remover_acesso_mentor(email: str):
    """Remove a flag de administrador de um usuário no Firestore."""
    from firebase_admin import auth as admin_auth
    try:
        user_record = admin_auth.get_user_by_email(email)
        db.collection("users_config").document(user_record.uid).set({
            "is_adm": False
        }, merge=True)
        return True, f"Acesso revogado de {email}."
    except admin_auth.UserNotFoundError:
        return False, "Usuário não encontrado."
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


def salvar_config_regras_firebase(user_id, configuracoes_dict):
    """Salva as regras dinâmicas de ação atreladas aos motivos de stop."""
    db.collection("configuracoes_usuario").document(user_id).set(configuracoes_dict, merge=True)

def buscar_config_regras_firebase(user_id):
    """Busca as regras dinâmicas do usuário."""
    doc_ref = db.collection("configuracoes_usuario").document(user_id)
    doc = doc_ref.get()
    if doc.exists:
        return doc.to_dict()
    return {}

def verificar_cota_ia(user_id):
    """
    Retorna a cota utilizada de IA e a data do último reset.
    Se a data do último reset for anterior a hoje (UTC), reseta e retorna 0.
    """
    from datetime import datetime, timezone
    hoje_utc = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    
    doc_ref = db.collection("users_config").document(user_id)
    doc = doc_ref.get()
    
    if doc.exists:
        dados = doc.to_dict()
        last_reset = dados.get("ia_last_reset_date")
        usage_count = dados.get("ia_usage_count", 0)
        
        if last_reset != hoje_utc:
            # Reseta a cota diária se for um novo dia
            doc_ref.set({"ia_last_reset_date": hoje_utc, "ia_usage_count": 0}, merge=True)
            return 0
        return usage_count
    else:
        # Se não existe config ainda
        doc_ref.set({"ia_last_reset_date": hoje_utc, "ia_usage_count": 0}, merge=True)
        return 0

def consumir_cota_ia(user_id, creditos=1):
    """
    Incrementa a quantidade de créditos usados hoje.
    """
    doc_ref = db.collection("users_config").document(user_id)
    doc_ref.set({"ia_usage_count": firestore.Increment(creditos)}, merge=True)

def verificar_saldo_creditos(user_id):
    """
    Retorna o saldo de créditos (credits).
    Reseta para 10 se hoje for um novo dia (UTC) e o saldo for menor que 10.
    """
    if not user_id:
        return 0
        
    from datetime import datetime, timezone
    hoje = datetime.now(timezone.utc).date()
    
    doc_ref = db.collection("users_config").document(user_id)
    doc = doc_ref.get()
    
    saldo = 10
    last_usage_date = None
    reset_necessario = False
    
    if doc.exists:
        dados = doc.to_dict()
        last_usage_val = dados.get("last_usage_date") # Campo oficial para reset
        
        # Converter dado do Firestore para date do Python
        if last_usage_val:
            try:
                # Firestore Timestamps têm o método .date() no SDK Admin
                if hasattr(last_usage_val, "date"):
                    last_usage_date = last_usage_val.date()
                else:
                    # Fallback para string ISO
                    last_usage_date = datetime.strptime(str(last_usage_val)[:10], "%Y-%m-%d").date()
            except Exception:
                last_usage_date = None

        # Lógica de Reset: Se mudou o dia (ou nunca usou), restaurar cortesia diária (10 fichas)
        if last_usage_date is None or hoje > last_usage_date:
            reset_necessario = True
            current_saldo = int(dados.get("credits", 0))
            # Só resetamos se o saldo atual for menor que a cortesia de 10 (preserva créditos ganhos/pagos)
            saldo = max(current_saldo, 10)
            
            # Atualizar banco com novo saldo e nova data de reset (convertida para datetime p/ o Firebase aceitar)
            doc_ref.set({
                "credits": saldo, 
                "last_usage_date": datetime.combine(hoje, datetime.min.time(), tzinfo=timezone.utc)
            }, merge=True)
        else:
            saldo = int(dados.get("credits", 10))
    else:
        # Documento não existe, inicializar com 10
        reset_necessario = True
        doc_ref.set({
            "credits": saldo, 
            "last_usage_date": datetime.combine(hoje, datetime.min.time(), tzinfo=timezone.utc)
        }, merge=True)

    print(f"[DEBUG] Data Atual UTC: {hoje} | Data Ultimo Uso: {last_usage_date} | Reset Necessário: {reset_necessario}")
    return saldo

def consumir_saldo_creditos(user_id, quantidade=1):
    """
    Consome 'quantidade' de créditos do saldo estrito de mentoria.
    """
    doc_ref = db.collection("users_config").document(user_id)
    doc_ref.set({"credits": firestore.Increment(-quantidade)}, merge=True)

# --- 4. FUNÇÕES DE HISTÓRICO DO MENTOR IA ---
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

def buscar_historico_mentor_firebase(user_id):
    """Busca as mensagens do chat, ordenadas pelo timestamp."""
    query = db.collection("mentor_chat_history").where(filter=FieldFilter("user_id", "==", user_id)).order_by("timestamp")
    mensagens_ref = query.stream()
    
    mensagens = []
    for doc in mensagens_ref:
        mensagens.append(doc.to_dict())
    return mensagens

def deletar_historico_mentor_firebase(user_id):
    """Apaga todas as mensagens do histórico do usuário logado."""
    query = db.collection("mentor_chat_history").where(filter=FieldFilter("user_id", "==", user_id)).stream()
    batch = db.batch()
    
    count = 0
    for doc in query:
        batch.delete(doc.reference)
        count += 1
        # Commit in parts se for muito grande
        if count % 500 == 0:
            batch.commit()
            batch = db.batch()
            
    if count % 500 != 0 or count == 0:
        batch.commit()

# --- 5. FUNÇÕES DO MÓDULO HODLER ---
def salvar_hold_config_firebase(user_id, config_dict):
    """Salva a configuração da carteira de longo prazo (ativos e % desejada)."""
    db.collection("holds_config").document(user_id).set(config_dict, merge=True)

def buscar_hold_config_firebase(user_id):
    """Busca a configuração da carteira do usuário."""
    doc_ref = db.collection("holds_config").document(user_id)
    doc = doc_ref.get()
    if doc.exists:
        return doc.to_dict()
    return {}

def salvar_hold_transaction_firebase(user_id, transaction_dict):
    """Salva um lançamento de hold (compra ou venda)."""
    transaction_dict["user_id"] = user_id
    db.collection("holds_transactions").add(transaction_dict)

def buscar_holds_transactions_firebase(user_id):
    """Busca todos os lançamentos de hold do usuário."""
    query = db.collection("holds_transactions").where(filter=FieldFilter("user_id", "==", user_id)).stream()
    transactions = []
    for doc in query:
        t_dict = doc.to_dict()
        t_dict["id"] = doc.id
        transactions.append(t_dict)
    
    # Ordenar por data (descendente) em memória se tiver data
    transactions.sort(key=lambda x: x.get("data", ""), reverse=True)
    return transactions

def deletar_hold_transaction_firebase(transaction_id):
    """Remove um lançamento do histórico de holds."""
    db.collection("holds_transactions").document(transaction_id).delete()

def salvar_portfolio_snapshot_firebase(user_id, date_str, snapshot_data):
    """Salva a fotografia diária da carteira em holds_portfolio_history."""
    # O user_id é guardado no doc e também date_str é chave e valor para fácil busca
    snapshot_data["user_id"] = user_id
    snapshot_data["data"] = date_str
    
    # Salvar na coleção com ID "{user_id}_{date_str}" para atuar como Upsert em caso de reload no mesmo dia
    doc_id = f"{user_id}_{date_str}"
    db.collection("holds_portfolio_history").document(doc_id).set(snapshot_data, merge=True)

def buscar_portfolio_history_firebase(user_id):
    """Retorna todos os snapshots diários da carteira do usuário ordenados."""
    query = db.collection("holds_portfolio_history").where(filter=FieldFilter("user_id", "==", user_id)).stream()
    history = []
    for doc in query:
        dados = doc.to_dict()
        dados["id"] = doc.id
        history.append(dados)
        
    history.sort(key=lambda x: x.get("data", ""))
    return history
