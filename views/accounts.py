import streamlit as st
import pandas as pd
import plotly.express as px
from datetime import date, datetime
from fpdf import FPDF

from database.models import Trade
from modules.database_manager import get_active_account, get_config, get_valor_risco_usd, save_account_config, create_account, delete_account, get_all_accounts, load_trades_df, update_trade, delete_trade, _import_csv_to_db, get_db_session
from sqlalchemy import select
from modules.logic_utils import _parse_csv_trades, _fetch_backpack_fills
from logic.calculator import compute_valor_risco_usd, get_accumulated_series, calculate_win_rate, calculate_expectancy, calculate_profit_factor, get_daily_pnl, calculate_max_drawdown

MOTIVOS_STOP = ["", "Stop de jogo", "Erro técnico/de leitura", "Erro de disciplina"]
ERROS_COMUNS = ["", "Sufocar o Trade (BE cedo demais)", "Alvo Encurtado (Sair antes do 3:1)", "Ignorar o BTC (Contexto Macro contra)", "FOMO (Forçar setup só pelo RR alto)", "Entrar antes do Sweep (Ignorar liquidez, PDH/L)", "Operar no Ruído (Feriado/Fim de Semana)", "Overtrading (Não respeitar limite de stops)", "Revenge Trading (Vingança)", "Micro-Gerenciamento (CHoCH forçado em LTF)"]

def page_config() -> None:
    """Aba Configurações Operacionais."""
    st.title(":material/settings: Configurações Operacionais")
    config = get_config()

    with st.form("form_config"):
        st.subheader("Parâmetros Globais")
        tamanho_banca = st.number_input(
            "Tamanho da Banca (USD)",
            min_value=10.0,
            value=float(config.tamanho_banca_usd),
            step=500.0,
            format="%.2f",
        )
        risco_pct = st.number_input(
            "% de Risco por Trade",
            min_value=0.1,
            max_value=100.0,
            value=float(config.risco_pct),
            step=0.1,
            format="%.1f",
        )
        valor_risco = compute_valor_risco_usd(tamanho_banca, risco_pct)
        st.info(
            f"**1R = ${valor_risco:.2f}** — Fórmula: (Banca × % Risco). "
            "Todas as métricas em USD serão recalculadas ao alterar estas configurações."
        )
        submitted = st.form_submit_button("Salvar Configurações")

    if submitted:
        save_config(tamanho_banca, risco_pct)
        st.success("Configurações salvas com sucesso!")
        st.session_state.valor_risco_usd = compute_valor_risco_usd(tamanho_banca, risco_pct)
        st.rerun()



@st.dialog("Confirmar Exclusão")
def confirm_deletion(account_id: int, account_nome: str):
    st.write(f"Tem certeza que deseja apagar a conta **{account_nome}** e todos os seus trades?")
    st.write("Esta ação é irreversível.")
    st.markdown("<br>", unsafe_allow_html=True)
    
    if st.button("Sim, excluir tudo", type="primary", use_container_width=True):
        delete_account(account_id)
        st.success(f"Conta '{account_nome}' excluída com sucesso.")
        
        if "active_account_id" in st.session_state and st.session_state.active_account_id == account_id:
            del st.session_state["active_account_id"]
            
        st.cache_data.clear()
        st.rerun()

def show_accounts() -> None:
    """Aba Gerenciar Contas."""
    st.title(":material/manage_accounts: Gerenciar Contas")
    
    accounts = get_all_accounts()
    
    st.subheader(":material/list: Suas Contas")
    
    if accounts:
        # Exibe as contas existentes
        for acc in accounts:
            with st.expander(f"Conta: {acc.nome} (ID: {acc.id})", expanded=False):
                # We use a container (or just direct widgets) instead of st.form to freely use columns and buttons
                edit_nome = st.text_input("Nome da Conta", value=acc.nome, key=f"edit_nome_{acc.id}")
                edit_banca = st.number_input(
                    "Tamanho da Banca (USD)",
                    min_value=10.0,
                    value=float(acc.tamanho_banca_usd),
                    step=500.0,
                    format="%.2f",
                    key=f"edit_banca_{acc.id}"
                )
                edit_risco = st.number_input(
                    "% de Risco por Trade",
                    min_value=0.1,
                    max_value=100.0,
                    value=float(acc.risco_pct),
                    step=0.1,
                    format="%.1f",
                    key=f"edit_risco_{acc.id}"
                )
                valor_risco_calc = compute_valor_risco_usd(edit_banca, edit_risco)
                st.info(f"O valor de R será recalculado para: **${valor_risco_calc:.2f}**")
                
                # CSS Customizado garantindo o background vermelho no botao de Deletar
                st.markdown(
                    """
                    <style>
                    div[data-testid="stButton"] button[kind="secondary"]:has(div:contains("Deletar Conta")) {
                        background-color: #FF4B4B !important;
                        color: white !important;
                        border-color: #FF4B4B !important;
                        font-weight: 600 !important;
                    }
                    div[data-testid="stButton"] button[kind="secondary"]:has(div:contains("Deletar Conta")):hover {
                        background-color: #e03a3a !important;
                        border-color: #e03a3a !important;
                    }
                    </style>
                    """, unsafe_allow_html=True
                )
                
                # Botões Lado a Lado dentro do expander (livre das restricoes de st.form)
                col1, col2 = st.columns(2)
                
                with col1:
                    if st.button(":material/sync: Atualizar Conta", key=f"btn_update_{acc.id}", use_container_width=True):
                        save_account_config(acc.id, edit_nome, edit_banca, edit_risco)
                        st.success(f"Conta '{edit_nome}' atualizada com sucesso!")
                        st.rerun()
                        
                with col2:
                    if st.button(":material/delete: Deletar Conta", key=f"btn_delete_{acc.id}", use_container_width=True):
                        confirm_deletion(acc.id, acc.nome)
    else:
        st.info("Nenhuma conta encontrada.")

    st.markdown("---")
    st.subheader(":material/add_circle: Criar Nova Conta")
    
    with st.form("form_create_account"):
        new_nome = st.text_input("Nome da Nova Conta", placeholder="Ex: Backpack Principal")
        new_banca = st.number_input(
            "Tamanho da Banca Inicial (USD)",
            min_value=10.0,
            value=10000.0,
            step=500.0,
            format="%.2f"
        )
        new_risco = st.number_input(
            "% de Risco por Trade",
            min_value=0.1,
            max_value=100.0,
            value=1.0,
            step=0.1,
            format="%.1f"
        )
        
        if st.form_submit_button("Criar Conta"):
            if not new_nome.strip():
                st.error("O nome da conta é obrigatório.")
            else:
                new_id = create_account(new_nome.strip(), new_banca, new_risco)
                st.success(f"Conta '{new_nome}' criada com sucesso!")
                # Optional: auto switch to new account
                st.session_state.active_account_id = new_id
                st.rerun()


