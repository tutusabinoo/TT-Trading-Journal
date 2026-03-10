import streamlit as st
import pandas as pd
import plotly.express as px
from datetime import date, datetime
import time
from fpdf import FPDF

from database.models import Trade
from modules.database_manager import get_active_account, get_config, get_valor_risco_usd, save_account_config, create_account, get_all_accounts, load_trades_df, update_trade, delete_trade, _import_csv_to_db, get_db_session, get_user_rules
from sqlalchemy import select
from modules.logic_utils import _parse_csv_trades, _fetch_backpack_fills
from logic.calculator import compute_valor_risco_usd, get_accumulated_series, calculate_win_rate, calculate_expectancy, calculate_profit_factor, get_daily_pnl, calculate_max_drawdown

MOTIVOS_STOP = ["", "Stop de jogo", "Erro técnico/de leitura", "Erro de disciplina"]
ERROS_COMUNS = [
    "", 
    "Sufocar o Trade (BE cedo demais)", 
    "Alvo Encurtado (Sair antes do 3:1)", 
    "Ignorar Contexto Macro (Contra HTF)", 
    "FOMO (Forçar setup pelo RR alto)", 
    "Antecipar Sweep (Entrar sem liquidez limpa)", 
    "Operar no Ruído (Feriado/Fim de Semana)", 
    "Overtrading (Não respeitar limite de stops)", 
    "Revenge Trading (Vingança)", 
    "Gatilho Inexistente (Entrar sem CHoCH em LTF)",
    "Falta de Confluência (Setup Incompleto)",
    "Risco Excessivo (Lote fora do plano)"
]

class HistoryPDF(FPDF):
    def header(self):
        self.set_font("helvetica", "B", 16)
        self.cell(0, 10, "Historico de Trades - Diario", 0, 1, "C")
        self.set_font("helvetica", "", 10)
        self.cell(0, 10, f"Gerado em: {datetime.now().strftime('%d/%m/%Y %H:%M')}", 0, 1, "R")
        self.ln(5)

def generate_history_pdf(df: pd.DataFrame) -> bytes:
    """Gera PDF listando todo o Historico usando nativamente fpdf2 table."""
    cols_order = [
        ("Data", "Data", 16),
        ("ativo", "Ativo", 16),
        ("tipo", "Dir.", 10),
        ("setup", "Setup", 20),
        ("resultado_r", "Res(R)", 13),
        ("resultado_usd_calc", "Res($)", 15),
        ("motivo_stop", "Motivo", 30),
        ("erro_comum", "Erro", 40),
        ("Ação", "Acao", 30),
        ("licao_do_dia", "Licao", 87)
    ]
    
    valid_cols = [c for c in cols_order if c[0] in df.columns]
    
    pdf = HistoryPDF(orientation="L", unit="mm", format="A4")
    pdf.set_margins(10, 10, 10)
    pdf.set_auto_page_break(auto=True, margin=20)
    pdf.add_page()
    
    if df.empty:
        pdf.cell(0, 10, "Nenhum trade para exibir.", 0, 1, "C")
        return bytes(pdf.output())

    pdf.set_font("helvetica", "", 8)
    
    col_widths = tuple(width for _, _, width in valid_cols)
    
    with pdf.table(
        col_widths=col_widths,
        text_align="LEFT",
        v_align="TOP",
        first_row_as_headings=True,
        cell_fill_color=255,
        cell_fill_mode="NONE",
        borders_layout="ALL",
        padding=1
    ) as table:
        # Header Row
        row = table.row()
        for _, col_name, _ in valid_cols:
            row.cell(col_name)
            
        # Data Rows
        for _, df_row in df.iterrows():
            row = table.row()
            for col_key, _, width in valid_cols:
                val = df_row.get(col_key, "")
                
                if col_key in ("Data", "data"):
                    val = pd.to_datetime(val).strftime("%d/%m/%Y") if pd.notna(val) else ""
                elif col_key == "ativo":
                    val = str(val).replace("_USDC_PERP", "")
                elif col_key in ("resultado_r", "resultado_usd_calc"):
                    try: fval = float(val) if pd.notna(val) else 0.0; val = f"{fval:.2f}"
                    except: val = "0.00"
                else:
                    val = str(val)
                
                # Campos que permitem quebra infinita
                if col_key not in ("licao_do_dia", "erro_comum", "motivo_stop"):
                    max_chars = int(width / 1.3)
                    val = str(val)[:max_chars] if len(str(val)) > max_chars else str(val)
                    
                row.cell(val)

    return bytes(pdf.output())

def apply_history_filters(df: pd.DataFrame) -> pd.DataFrame:
    """Filtros do histórico."""
    if df.empty:
        return df

    st.subheader(":material/filter_alt: Filtros")
    col1, col2, col3 = st.columns(3)
    with col1:
        min_date = df["data"].min()
        max_date = df["data"].max()
        date_range = st.date_input("Período", value=(min_date, max_date))
    with col2:
        ativos = sorted(df["ativo"].dropna().unique().tolist())
        ativo_sel = st.selectbox("Ativo", options=["Todos"] + ativos)
    with col3:
        setups = sorted(df["setup"].dropna().unique().tolist())
        setup_sel = st.selectbox("Setup", options=["Todos"] + setups)

    filtered = df.copy()
    if isinstance(date_range, tuple) and len(date_range) == 2:
        start, end = date_range
        filtered = filtered[(filtered["data"] >= start) & (filtered["data"] <= end)]
    if ativo_sel and ativo_sel != "Todos":
        filtered = filtered[filtered["ativo"] == ativo_sel]
    if setup_sel and setup_sel != "Todos":
        filtered = filtered[filtered["setup"] == setup_sel]
    return filtered

def show_history() -> None:
    """Histórico de Trades com Edição e Exclusão Reativa."""
    st.title(":material/history: Histórico de Trades")
    
    active_account = get_active_account()
    if not active_account:
        st.info("Nenhuma conta selecionada.")
        return

    df = load_trades_df(active_account.id)

    if df.empty:
        st.info("Nenhum trade registrado ainda.")
        return

    filtered = apply_history_filters(df)
    
    valor_risco = active_account.valor_risco_usd if active_account else 100.0

    st.subheader(":material/table_chart: Tabela de Trades — Editar e Excluir")
    df_show = filtered.copy()
    
    # Nova Coluna Automática 'Ação'
    if "acao" not in df_show.columns:
        df_show["acao"] = None
    df_show["Ação"] = df_show["acao"].fillna("")

    display_cols = [
        "data", "ativo", "tipo", "setup",
        "resultado_r", "resultado_financeiro", 
        "motivo_stop", "Ação", "erro_comum", "licao_do_dia", "imagem_url"
    ]
    
    for col in display_cols:
        if col not in df_show.columns:
            df_show[col] = 0.0 if col in ["resultado_financeiro", "resultado_r"] else None

    df_edit = df_show[display_cols + ["id"]].copy()

    rename_map = {
        "data": "Data",
        "ativo": "Ativo",
        "tipo": "Direção",
        "setup": "Setup utilizado",
        "resultado_financeiro": "Resultado ($)",
        "resultado_r": "Resultado (RR)",
        "motivo_stop": "Motivo Stop",
        "erro_comum": "Erro Comum",
        "licao_do_dia": "Lição",
        "imagem_url": "Link Imagem"
    }
    df_edit = df_edit.rename(columns=rename_map)
    
    col_motivo = rename_map["motivo_stop"]
    col_erro = rename_map["erro_comum"]
    col_licao = rename_map["licao_do_dia"]
    col_img = rename_map["imagem_url"]
    col_setup = rename_map["setup"]
    
    for col in [col_erro, col_motivo, col_licao, col_img]:
        df_edit[col] = df_edit[col].fillna("").astype(str)

    if "Data" in df_edit.columns:
        df_edit["Data"] = pd.to_datetime(df_edit["Data"], errors='coerce')
        df_edit = df_edit.sort_values(by="Data", ascending=False)
        df_edit["Data"] = df_edit["Data"].dt.date 

    column_config = {
        "Data": st.column_config.DateColumn("Data", format="DD/MM/YYYY"),
        col_motivo: st.column_config.SelectboxColumn("Motivo Stop", options=MOTIVOS_STOP),
        col_erro: st.column_config.SelectboxColumn("Erro Comum", options=ERROS_COMUNS),
        col_licao: st.column_config.TextColumn("Lição", width="medium"),
        col_img: st.column_config.TextColumn("Link Imagem", width="medium"),
        "Resultado ($)": st.column_config.NumberColumn("Resultado ($)", format="$%.2f", disabled=True),
        "Resultado (RR)": st.column_config.ProgressColumn("Resultado (RR)", format="%.2f R", min_value=-2.0, max_value=10.0),
        "Ação": st.column_config.TextColumn("Ação", disabled=True, width="medium"),
        "id": None
    }

    df_editor_input = df_edit.copy()

    # Data editor setup
    edited = st.data_editor(
        df_editor_input,
        column_config=column_config,
        use_container_width=True,
        hide_index=True,
        key="history_editor",
    )

    if st.button("Salvar alterações"):
        has_changes = False
        if "history_editor" in st.session_state:
            edits = st.session_state["history_editor"].get("edited_rows", {})
            if edits:
                has_changes = True
                for idx_str, changes in edits.items():
                    idx = int(idx_str)
                    row = edited.iloc[idx]
                    tid = str(row.get("id", ""))
                    
                    if tid and tid.strip() and tid.lower() != "nan":
                        erro_val = str(row.get(col_erro, "") or "").strip()
                        motivo_val = str(row.get(col_motivo, "") or "").strip()
                        
                        regras_acao_dinamicas = get_user_rules()
                        
                        acao_val = None
                        if motivo_val in regras_acao_dinamicas and motivo_val:
                            acao_val = regras_acao_dinamicas[motivo_val]
                        
                        # Se motivo for limpo da tela, a ação também some
                        if not motivo_val:
                            acao_val = None
                            
                        update_trade(
                            tid,
                            setup=row.get(col_setup) or None,
                            erro_comum=erro_val or None,
                            motivo_stop=motivo_val or None,
                            licao_do_dia=str(row.get(col_licao, "") or "").strip() or None,
                            imagem_url=str(row.get(col_img, "") or "").strip() or None,
                            acao=acao_val
                        )

        if has_changes:
            del st.session_state["history_editor"]
            st.cache_data.clear()
            st.success("Alterações salvas no Banco de Dados.")
            time.sleep(0.5)
            st.rerun()
        else:
            st.info("Nenhuma modificação foi detectada.")

    st.subheader(":material/delete: Excluir Trade")
    
    if not filtered.empty:
        # Firebase ids are strings. Provide "" as the empty selector logic.
        ids_exclusao = [""] + filtered["id"].dropna().astype(str).tolist()
        
        def formatar_trade_id(t_id):
            if not t_id:
                return "Selecione..."
            row = filtered[filtered["id"] == t_id].iloc[0]
            t_data = pd.to_datetime(row["data"]).strftime("%Y-%m-%d") if pd.notna(row["data"]) else "Data Desc."
            t_ativo = str(row.get("ativo", "Ativo")).replace("_USDC_PERP", "")
            t_rr = f"{float(row.get('resultado_r', 0)):.2f}"
            return f"{t_data} | {t_ativo} | {t_rr} RR"
            
        sel = st.selectbox(
            "Selecione o Trade para Excluir", 
            options=ids_exclusao,
            format_func=formatar_trade_id
        )
        
        # CSS Customizado garantindo o background vermelho no botao de Excluir
        st.markdown(
            """
            <style>
            div[data-testid="stButton"] button[kind="primary"]:has(div:contains("Excluir")) {
                background-color: #FF4B4B !important;
                color: white !important;
                border-color: #FF4B4B !important;
                font-weight: 600 !important;
            }
            div[data-testid="stButton"] button[kind="primary"]:has(div:contains("Excluir")):hover {
                background-color: #e03a3a !important;
                border-color: #e03a3a !important;
            }
            </style>
            """, unsafe_allow_html=True
        )
        
        if sel and st.button(":material/delete: Excluir", type="primary"):
            if delete_trade(sel):
                st.success("Excluído com sucesso.")
                time.sleep(0.5)
                st.rerun()

    st.markdown("---")
    pdf_bytes_hist = generate_history_pdf(filtered)
    st.download_button(
        label=":material/download: Baixar Histórico de Trades (PDF)",
        data=pdf_bytes_hist,
        file_name=f"Historico_Trades_{datetime.now().strftime('%Y%m%d')}.pdf",
        mime="application/pdf"
    )
