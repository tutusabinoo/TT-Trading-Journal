import pandas as pd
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
    salvar_mensagem_mentor_firebase,
    buscar_historico_mentor_firebase,
    deletar_historico_mentor_firebase
)
from logic.calculator import compute_valor_risco_usd

class SubAccountWrapper:
    """Wrapper para simular a classe Account do SQLAlchemy usando os dados do Firestore"""
    def __init__(self, doc_id, adict):
        self.id = doc_id
        self.nome = adict.get("nome", "Conta Sem Nome")
        self.tamanho_banca_usd = float(adict.get("tamanho_banca_usd", 10000.0))
        self.risco_pct = float(adict.get("risco_pct", 1.0))
        self.valor_risco_usd = compute_valor_risco_usd(self.tamanho_banca_usd, self.risco_pct)

def get_all_accounts() -> list[SubAccountWrapper]:
    user_id = st.session_state.get('user_id')
    if not user_id:
        return []
        
    accounts_list = buscar_sub_accounts_firebase(user_id)
    return [SubAccountWrapper(a["id"], a) for a in accounts_list]

def create_account(nome: str, tamanho_banca_usd: float, risco_pct: float) -> str:
    user_id = st.session_state.get('user_id')
    if not user_id:
        return ""
    
    nova_conta = {
        "nome": nome,
        "tamanho_banca_usd": tamanho_banca_usd,
        "risco_pct": risco_pct
    }
    return salvar_sub_account_firebase(user_id, nova_conta)

def save_account_config(account_id: str, nome: str, tamanho_banca_usd: float, risco_pct: float) -> None:
    atualizar_sub_account_firebase(account_id, {
        "nome": nome,
        "tamanho_banca_usd": tamanho_banca_usd,
        "risco_pct": risco_pct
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

def load_trades_df(conta_id: str) -> pd.DataFrame:
    user_id = st.session_state.get('user_id')
    if not user_id or not conta_id:
        return pd.DataFrame()
        
    trades_list = buscar_trades_firebase(user_id, sub_account_id=conta_id)
    if not trades_list:
        return pd.DataFrame()
        
    df = pd.DataFrame(trades_list)
    if "data" in df.columns:
        df["data"] = pd.to_datetime(df["data"]).dt.date
    if "resultado_r" in df.columns:
        df["resultado_r"] = pd.to_numeric(df["resultado_r"], errors="coerce").fillna(0)
    if "ativo" in df.columns:
        df["ativo"] = df["ativo"].astype(str).str.replace("_USDC_PERP", "", regex=False)
        
    if "data" in df.columns:
        df = df.sort_values(by="data", ascending=False)
    return df

def update_trade(trade_id: str, **kwargs) -> bool:
    try:
        atualizar_trade_firebase(trade_id, kwargs)
        return True
    except Exception as e:
        print(f"Erro ao atualizar trade: {e}")
        return False

def delete_trade(trade_id: str) -> bool:
    try:
        deletar_trade_firebase(trade_id)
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

