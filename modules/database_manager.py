import streamlit as st
import pandas as pd
from sqlalchemy import create_engine, select, text
from sqlalchemy.orm import sessionmaker
from datetime import date
from database.models import Base, Account, Trade
from logic.calculator import compute_valor_risco_usd

import os

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATABASE_URL = f"sqlite:///{os.path.join(BASE_DIR, 'trades.db')}"
engine = create_engine(DATABASE_URL, echo=False, future=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base.metadata.create_all(bind=engine)

def _migrate_existing_db() -> None:
    """Adiciona colunas novas em tabelas existentes (compatibilidade)."""
    with engine.connect() as conn:
        try:
            r = conn.execute(
                text("SELECT name FROM sqlite_master WHERE type='table' AND name='trades'")
            )
            if r.fetchone() is None:
                return
        except Exception:
            return

        r = conn.execute(text("PRAGMA table_info(trades)"))
        cols = {row[1] for row in r.fetchall()}
        new_cols = [
            ("resultado_r", "REAL"),
            ("playbook_score", "INTEGER"),
            ("mfe_r", "REAL"),
            ("mae_r", "REAL"),
            ("erro_comum", "VARCHAR(50)"),
            ("licao_do_dia", "TEXT"),
            ("status_be", "VARCHAR(10)"),
            ("motivo_stop", "VARCHAR(50)"),
            ("importado_csv", "INTEGER"),
            ("opened_at_iso", "VARCHAR(50)"),
            ("exchange_trade_id", "VARCHAR(100)"),
            ("acao_concluida", "INTEGER"),
            ("acao", "VARCHAR(200)"),
            ("conta_id", "INTEGER"),
            ("pnl_bruto", "REAL"),
            ("taxas_fees", "REAL"),
        ]
        for col_name, col_type in new_cols:
            if col_name not in cols:
                try:
                    conn.execute(text(f"ALTER TABLE trades ADD COLUMN {col_name} {col_type}"))
                    conn.commit()
                except Exception:
                    conn.rollback()
                    
        # Migrate ConfigSettings to Accounts and ensure default account exists
        try:
            r = conn.execute(text("SELECT id FROM accounts LIMIT 1"))
            if r.fetchone() is None:
                # Need to seed default account
                r_config = conn.execute(text("SELECT tamanho_banca_usd, risco_pct, valor_risco_usd FROM config_settings LIMIT 1"))
                config_row = r_config.fetchone()
                if config_row:
                    banca, risco, valor = config_row
                else:
                    banca, risco, valor = 10000.0, 1.0, 100.0
                
                conn.execute(
                    text("INSERT INTO accounts (nome, tamanho_banca_usd, risco_pct, valor_risco_usd) VALUES (:nome, :banca, :risco, :valor)"),
                    {"nome": "Conta Principal", "banca": banca, "risco": risco, "valor": valor}
                )
                conn.commit()
                
                # Assign all existing trades to this first account (ID 1)
                conn.execute(text("UPDATE trades SET conta_id = 1 WHERE conta_id IS NULL"))
                conn.commit()
        except Exception:
            conn.rollback()
        
        conn.commit()

_migrate_existing_db()

def get_db_session():
    """Retorna sessão do banco de dados."""
    return SessionLocal()

def get_all_accounts() -> list[Account]:
    session = get_db_session()
    try:
        stmt = select(Account).order_by(Account.id)
        return session.execute(stmt).scalars().all()
    finally:
        session.close()

def get_active_account() -> Account:
    """Retorna a conta ativa ou cria a Conta Principal se não existir."""
    session = get_db_session()
    try:
        if "active_account_id" in st.session_state:
            stmt = select(Account).where(Account.id == st.session_state.active_account_id)
            account = session.execute(stmt).scalar_one_or_none()
            if account:
                return account

        # Se não tem id na session state ou não encontrou, pega a primeira
        stmt = select(Account).order_by(Account.id).limit(1)
        account = session.execute(stmt).scalar_one_or_none()
        
        if account is None:
            # Cria a conta padrão
            account = Account(
                nome="Conta Principal",
                tamanho_banca_usd=10000.0,
                risco_pct=1.0,
                valor_risco_usd=100.0,
            )
            session.add(account)
            session.commit()
            session.refresh(account)
            
        st.session_state.active_account_id = account.id
        return account
    finally:
        session.close()

def get_config() -> Account:
    """Compatibilidade: Retorna a conta ativa como se fosse a config."""
    return get_active_account()

def get_valor_risco_usd() -> float:
    """
    Retorna o valor de 1R em USD pela fórmula obrigatória.
    Resultado USD = (Banca × % Risco) × Resultado_em_R
    """
    cfg = get_config()
    return compute_valor_risco_usd(cfg.tamanho_banca_usd, cfg.risco_pct)

def save_account_config(account_id: int, nome: str, tamanho_banca_usd: float, risco_pct: float) -> None:
    """Salva configurações de uma conta específica."""
    session = get_db_session()
    try:
        stmt = select(Account).where(Account.id == account_id)
        account = session.execute(stmt).scalar_one_or_none()
        if account:
            account.nome = nome
            account.tamanho_banca_usd = tamanho_banca_usd
            account.risco_pct = risco_pct
            account.valor_risco_usd = compute_valor_risco_usd(tamanho_banca_usd, risco_pct)
            session.commit()
    finally:
        session.close()

def create_account(nome: str, tamanho_banca_usd: float, risco_pct: float) -> int:
    session = get_db_session()
    try:
        account = Account(
            nome=nome,
            tamanho_banca_usd=tamanho_banca_usd,
            risco_pct=risco_pct,
            valor_risco_usd=compute_valor_risco_usd(tamanho_banca_usd, risco_pct)
        )
        session.add(account)
        session.commit()
        session.refresh(account)
        return account.id
    finally:
        session.close()

def delete_account(account_id: int) -> bool:
    """Exclui uma conta e todos os trades vinculados a ela."""
    session = get_db_session()
    try:
        session.execute(text(f"DELETE FROM trades WHERE conta_id = {account_id}"))
        session.execute(text(f"DELETE FROM accounts WHERE id = {account_id}"))
        session.commit()
        return True
    except Exception as e:
        session.rollback()
        import streamlit as st
        st.error(f"Erro ao deletar conta: {e}")
        return False
    finally:
        session.close()

def load_trades_df(conta_id: int) -> pd.DataFrame:
    """Carrega trades e RECALCULA o resultado financeiro reativamente ao valor de risco atual."""
    if not conta_id:
        return pd.DataFrame()

    try:
        df = pd.read_sql(f"SELECT * FROM trades WHERE conta_id = {conta_id} ORDER BY data DESC", engine)
    except Exception:
        return pd.DataFrame()

    if df.empty:
        return df

    df["data"] = pd.to_datetime(df["data"]).dt.date

    # REATIVIDADE: Garante que resultado_r seja numérico
    df["resultado_r"] = pd.to_numeric(df["resultado_r"], errors="coerce").fillna(0)

    # Limpeza de strings: remover '_USDC_PERP'
    df["ativo"] = df["ativo"].astype(str).str.replace("_USDC_PERP", "", regex=False)

    return df

def _trade_exists_by_opened_ativo(
    session, opened_at_iso: str | None, ativo: str, data_val: date | None = None
) -> bool:
    """
    Verifica duplicata: (opened_at_iso, ativo) se disponível, senão (data, ativo).
    """
    if opened_at_iso and ativo:
        stmt = select(Trade).where(
            Trade.opened_at_iso == opened_at_iso,
            Trade.ativo == ativo,
        )
        if session.execute(stmt).scalars().first() is not None:
            return True
    if data_val and ativo:
        stmt = select(Trade).where(Trade.data == data_val, Trade.ativo == ativo)
        return session.execute(stmt).scalars().first() is not None
    return False

def _import_csv_to_db(trades_rows: list[dict], valor_risco: float, conta_id: int, progress_callback=None) -> tuple[int, int, int]:
    session = get_db_session()
    
    if not conta_id:
        return 0, 0, 0
    
    inseridos = 0
    falhas = 0
    duplicados = 0
    total = len(trades_rows)

    try:
        for i, row in enumerate(trades_rows):
            if progress_callback:
                progress_callback((i + 1) / total)

            try:
                # 1. Verificar duplicata antes de tentar salvar
                if _trade_exists_by_opened_ativo(session, row.get("opened_at_iso"), row["ativo"], row["data"]):
                    duplicados += 1
                    continue

                # 2. Criar objeto Trade
                t = Trade(
                    conta_id=conta_id,
                    data=row["data"],
                    ativo=row["ativo"],
                    tipo=row["tipo"],
                    resultado_r=row["resultado_r"],
                    status_be=row["status_be"],
                    importado_csv=1,
                    opened_at_iso=row.get("opened_at_iso"),
                    setup=None,
                    motivo_stop=None,
                    erro_comum=None,
                    licao_do_dia=None,
                    pnl_bruto=None, # Importações diretas de Net PnL não guardam Bruto
                    taxas_fees=None,
                    resultado_financeiro=row["resultado_financeiro"]
                )
                
                session.add(t)
                
                if (i + 1) % 50 == 0:
                    session.commit()
                
                inseridos += 1
            except Exception as e:
                print(f"Falha na linha {i}: {e}")
                session.rollback()
                falhas += 1
        
        session.commit()
    finally:
        session.close()

    return inseridos, falhas, duplicados

def update_trade(trade_id: int, **kwargs) -> bool:
    session = get_db_session()
    try:
        stmt = select(Trade).where(Trade.id == trade_id)
        trade = session.execute(stmt).scalars().first()
        if trade:
            for k, v in kwargs.items():
                if hasattr(trade, k):
                    setattr(trade, k, v)
            session.commit()
            return True
        return False
    except Exception:
        session.rollback()
        return False
    finally:
        session.close()

def delete_trade(trade_id: int) -> bool:
    session = get_db_session()
    try:
        stmt = select(Trade).where(Trade.id == trade_id)
        trade = session.execute(stmt).scalars().first()
        if trade:
            session.delete(trade)
            session.commit()
            return True
        return False
    except Exception:
        session.rollback()
        return False
    finally:
        session.close()
