import pandas as pd
import numpy as np
import streamlit as st
from datetime import date
from database.firebase_manager import (
    buscar_trades_firebase, 
    salvar_trade_firebase, 
    atualizar_trade_firebase, 
    deletar_trade_firebase, 
    salvar_sub_account_firebase,
    buscar_sub_accounts_firebase,
    atualizar_sub_account_firebase,
    deletar_sub_account_firebase,
    salvar_config_regras_firebase,
    buscar_config_regras_firebase,
    verificar_cota_ia,
    consumir_cota_ia,
    verificar_saldo_creditos,
    consumir_saldo_creditos,
    salvar_mensagem_mentor_firebase,
    buscar_historico_mentor_firebase,
    deletar_historico_mentor_firebase,
    salvar_perfil_usuario,
    buscar_alunos_compartilhados,
    conceder_acesso_mentor,
    remover_acesso_mentor,
    buscar_mentores
)
from logic.calculator import compute_valor_risco_usd

class SubAccountWrapper:
    """Wrapper para simular a classe Account do SQLAlchemy usando os dados do Firestore"""
    def __init__(self, doc_id, adict):
        self.id = doc_id
        self.nome = adict.get("nome", "Conta Sem Nome")
        self.tamanho_banca_usd = float(adict.get("tamanho_banca_usd", 10000.0))
        self.risco_pct = float(adict.get("risco_pct", 1.0))
        self.print_obrigatorio = adict.get("print_obrigatorio", "Não")
        self.valor_risco_usd = compute_valor_risco_usd(self.tamanho_banca_usd, self.risco_pct)

def get_all_accounts() -> list[SubAccountWrapper]:
    user_id = st.session_state.get('user_id')
    if not user_id:
        return []
        
    accounts_list = buscar_sub_accounts_firebase(user_id)
    return [SubAccountWrapper(a["id"], a) for a in accounts_list]

def create_account(nome: str, tamanho_banca_usd: float, risco_pct: float, print_obrigatorio: str = "Não") -> str:
    user_id = st.session_state.get('user_id')
    if not user_id:
        return ""
    
    nova_conta = {
        "nome": nome,
        "tamanho_banca_usd": tamanho_banca_usd,
        "risco_pct": risco_pct,
        "print_obrigatorio": print_obrigatorio
    }
    return salvar_sub_account_firebase(user_id, nova_conta)

def save_account_config(account_id: str, nome: str, tamanho_banca_usd: float, risco_pct: float, print_obrigatorio: str = "Não") -> None:
    atualizar_sub_account_firebase(account_id, {
        "nome": nome,
        "tamanho_banca_usd": tamanho_banca_usd,
        "risco_pct": risco_pct,
        "print_obrigatorio": print_obrigatorio
    })

def delete_account(account_id: str) -> bool:
    try:
        deletar_sub_account_firebase(account_id)
        return True
    except Exception as e:
        print(f"Erro ao deletar conta {account_id}: {e}")
        return False

def save_user_rules(regras_dict: dict) -> bool:
    user_id = st.session_state.get('user_id')
    if not user_id: return False
    try:
        salvar_config_regras_firebase(user_id, regras_dict)
        return True
    except Exception as e:
        print(f"Erro ao salvar regras: {e}")
        return False

def get_user_rules() -> dict:
    default_rules = {
        "Stop de jogo": "OK",
        "Erro técnico/de leitura": "Reestudar o print do momento do trade",
        "Erro de disciplina": "30 flexões/ABS no próximo treino"
    }
    user_id = st.session_state.get('user_id')
    if not user_id:
        return default_rules
    try:
        user_defined = buscar_config_regras_firebase(user_id)
        if not user_defined:
            return default_rules
        
        # Merge de defaults com os customizados do usuário (pra casos que faltam chaves)
        merged = default_rules.copy()
        for k, v in user_defined.items():
            if v and str(v).strip():
                merged[k] = v
        return merged
    except Exception as e:
        print(f"Erro ao buscar regras: {e}")
        return default_rules

def get_active_account() -> SubAccountWrapper | None:
    accounts = get_all_accounts()
    if not accounts:
        return None
        
    if "active_account_id" in st.session_state:
        for acc in accounts:
            if acc.id == st.session_state.active_account_id:
                return acc
                
    # Fallback to first
    st.session_state.active_account_id = accounts[0].id
    return accounts[0]

def get_config() -> SubAccountWrapper | None:
    return get_active_account()

def get_valor_risco_usd() -> float:
    acc = get_active_account()
    return acc.valor_risco_usd if acc else 0.0

def load_trades_df(conta_id: str = None, target_user_id: str = None) -> pd.DataFrame:
    """Carrega os trades. 
    Se target_user_id for passado, traz tudo desse usuário (Mentor mode). 
    Caso contrário, busca do usuário logado (podendo filtrar por conta_id)."""
    user_id = target_user_id or st.session_state.get('user_id')
    
    if not user_id:
        return pd.DataFrame()
        
    trades_list = buscar_trades_firebase(user_id, sub_account_id=conta_id)
    if not trades_list:
        return pd.DataFrame()
        
    df = pd.DataFrame(trades_list)
    
    # --- NORMALIZAÇÃO DE SCHEMA (TRADES ANTIGOS) ---
    expected_metrics = ["mfe", "mae", "checklist_score", "resultado_r"]
    for col in expected_metrics:
        if col not in df.columns:
            df[col] = np.nan
        else:
            # Converte para numérico, mantendo NaNs onde houver erro ou valor nulo
            df[col] = pd.to_numeric(df[col], errors="coerce")
            
    if "sentimento" not in df.columns:
        df["sentimento"] = "Não Registrado"
    else:
        df["sentimento"] = df["sentimento"].fillna("Não Registrado")

    if "session" not in df.columns:
        df["session"] = None
    else:
        df["session"] = df["session"].fillna(None)

    if "data" in df.columns:
        df["data"] = pd.to_datetime(df["data"]).dt.date
    if "ativo" in df.columns:
        df["ativo"] = df["ativo"].astype(str).str.replace("_USDC_PERP", "", regex=False)
        
    if "data" in df.columns:
        df = df.sort_values(by="data", ascending=False)
    return df
    
def get_alunos_compartilhados() -> list:
    """Retorna lista de dicionários com user_id e email dos alunos que compartilham dados."""
    try:
        return buscar_alunos_compartilhados()
    except Exception as e:
        print(f"Erro ao buscar alunos: {e}")
        return []

def set_perfil_usuario(email: str, share: bool) -> bool:
    """Atualiza as preferências do usuário no Firebase."""
    user_id = st.session_state.get('user_id')
    if not user_id:
        return False
    try:
        # Pega do session_state caso já tenhamos logado um nome
        nome = st.session_state.get("user_name", "")
        # Mas 'salvar_perfil_usuario' só tá pedindo email e share no original.
        # Vou atualizar o firebase manager para não quebrar.
        salvar_perfil_usuario(user_id, email, share)
        return True
    except Exception as e:
        print(f"Erro ao salvar perfil: {e}")
        return False

def invite_mentor(email: str) -> tuple[bool, str]:
    """Concede acesso administrativo a um usuário existente."""
    try:
        return conceder_acesso_mentor(email)
    except Exception as e:
        return False, str(e)

def revoke_mentor(email: str) -> tuple[bool, str]:
    """Remove acesso administrativo de um usuário."""
    try:
        return remover_acesso_mentor(email)
    except Exception as e:
        return False, str(e)

def get_mentors_list() -> list:
    """Retorna a lista de mentores ativos."""
    try:
        return buscar_mentores()
    except Exception as e:
        print(f"Erro ao buscar mentores: {e}")
        return []


def update_trade(trade_id: str, **kwargs) -> bool:
    user_id = st.session_state.get('user_id')
    if not user_id:
        return False
    try:
        atualizar_trade_firebase(user_id, trade_id, kwargs)
        return True
    except Exception as e:
        print(f"Erro ao atualizar trade: {e}")
        return False

def delete_trade(trade_id: str) -> bool:
    user_id = st.session_state.get('user_id')
    if not user_id:
        return False
    try:
        deletar_trade_firebase(user_id, trade_id)
        return True
    except Exception as e:
        print(f"Erro ao deletar trade: {e}")
        return False

def _trade_exists_by_opened_ativo(opened_at_iso: str | None, ativo: str, data_val: str | None = None, trades_df: pd.DataFrame = None) -> bool:
    if trades_df is None or trades_df.empty:
        return False
        
    if opened_at_iso and ativo and "opened_at_iso" in trades_df.columns:
        if not trades_df[ (trades_df['opened_at_iso'] == opened_at_iso) & (trades_df['ativo'] == ativo) ].empty:
            return True
            
    if data_val and ativo and "data" in trades_df.columns:
        if not trades_df[ (trades_df['data'].astype(str) == str(data_val)) & (trades_df['ativo'] == ativo) ].empty:
            return True
            
    return False

def _import_csv_to_db(trades_rows: list[dict], valor_risco: float, conta_id: str, progress_callback=None) -> tuple[int, int, int]:
    user_id = st.session_state.get('user_id')
    if not user_id or not conta_id:
        return 0, 0, 0
        
    inseridos = 0
    falhas = 0
    duplicados = 0
    total = len(trades_rows)
    
    existing_df = load_trades_df(conta_id)

    for i, row in enumerate(trades_rows):
        if progress_callback:
            progress_callback((i + 1) / total)
            
        try:
            if _trade_exists_by_opened_ativo(row.get("opened_at_iso"), row["ativo"], row["data"], existing_df):
                duplicados += 1
                continue
                
            novo_trade = {
                "conta_id": conta_id,
                "data": str(row["data"]),
                "ativo": row["ativo"],
                "tipo": row["tipo"],
                "resultado_r": row["resultado_r"],
                "status_be": row["status_be"],
                "importado_csv": 1,
                "opened_at_iso": row.get("opened_at_iso"),
                "setup": None,
                "motivo_stop": None,
                "erro_comum": None,
                "licao_do_dia": None,
                "pnl_bruto": None,
                "taxas_fees": None,
                "resultado_financeiro": row["resultado_financeiro"]
            }
            salvar_trade_firebase(user_id, novo_trade)
            inseridos += 1
        except Exception as e:
            print(f"Falha na linha {i}: {e}")
            falhas += 1
            
    return inseridos, falhas, duplicados

# --- WRAPPERS MENTOR IA ---

def save_mentor_message(role: str, content: str, has_image: bool = False) -> bool:
    user_id = st.session_state.get('user_id')
    if not user_id:
        return False
    try:
        salvar_mensagem_mentor_firebase(user_id, role, content, has_image)
        return True
    except Exception as e:
        print(f"Erro ao salvar mensagem do Mentor: {e}")
        return False

def get_mentor_history() -> list:
    user_id = st.session_state.get('user_id')
    if not user_id:
        return []
    try:
        return buscar_historico_mentor_firebase(user_id)
    except Exception as e:
        print(f"Erro ao buscar histórico do Mentor: {e}")
        return []

def clear_mentor_history() -> bool:
    user_id = st.session_state.get('user_id')
    if not user_id:
        return False
    try:
        deletar_historico_mentor_firebase(user_id)
        return True
    except Exception as e:
        print(f"Erro ao apagar histórico do Mentor: {e}")
        return False

class DummySession:
    def add(self, *args, **kwargs): pass
    def commit(self, *args, **kwargs): pass
    def refresh(self, *args, **kwargs): pass
    def rollback(self, *args, **kwargs): pass
    def close(self, *args, **kwargs): pass
    
def get_db_session():
    return DummySession()

