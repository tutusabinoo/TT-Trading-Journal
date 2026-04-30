import streamlit as st
import pandas as pd
import plotly.express as px
from datetime import date, datetime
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


import time
import traceback
from decimal import Decimal

def show_imports() -> None:
    """Página de Lançamento de Trades: Suporta Importação via CSV, Lançamento Manual e Integração Backpack API."""
    st.title(":material/add_circle: Lançar Trade")
    
    config = get_config()
    valor_risco = get_valor_risco_usd()

    st.info(
        f"Com o teu risco atual de **{config.risco_pct}%**, cada trade vale "
        f"**${valor_risco:.2f} por R** (1R = Banca × % Risco)."
    )

    tab_manual, tab_csv, tab_api = st.tabs(["Lançamento Manual", "Importar CSV", "Integração API"])

    # --- 1. SECÇÃO DE LANÇAMENTO MANUAL ---
    with tab_manual:
        st.subheader("Lançamento Manual")
        with st.form("form_trade_manual", clear_on_submit=True):
            col1, col2, col3 = st.columns(3)
            with col1:
                ativo = st.text_input("Ativo (ex: BTC_USDC_PERP)").strip().upper()
            with col2:
                tipo = st.selectbox("Tipo de Operação", ["Long", "Short"])
            with col3:
                setup = st.text_input("Setup (ex: Breakout, Retest)")

            col4, col5, col6 = st.columns(3)
            with col4:
                pnl_bruto = st.number_input("PnL Bruto ($)", value=0.0, step=1.0, format="%.2f")
            with col5:
                taxas_fees = st.number_input("Taxas/Fees ($)", value=0.0, min_value=0.0, step=0.1, format="%.2f")
            with col6:
                trade_date = st.date_input("Data", value=date.today())

            col7, col8, col9 = st.columns(3)
            with col7:
                motivo_stop = st.selectbox("Motivo do Stop", options=[""] + MOTIVOS_STOP)
            with col8:
                erro_comum = st.selectbox("Erro Comum", options=[""] + ERROS_COMUNS)
            with col9:
                session = st.selectbox(
                    "Sessão", 
                    options=["Ásia", "Europa", "Nova York (NY)"],
                    help="Ásia: 20:00 - 04:00 (BRT)\n\nEuropa: 04:00 - 12:00 (BRT)\n\nNova York (NY): 09:00 - 17:00 (BRT)"
                )
            
            st.markdown("---")
            st.markdown("##### Métricas de Preço")
            col_m1, col_m2 = st.columns(2)
            with col_m1:
                mfe = st.number_input("MFE (Max Run-up em RR)", value=0.0, step=0.1, format="%.1f", help="Máximo que o trade pagou em RR antes de fechar.")
            with col_m2:
                mae = st.number_input(
                    "MAE (Max Drawdown)", 
                    value=0.0, 
                    step=0.1, 
                    format="%.1f", 
                    help="Recuo máximo contra a entrada (Apenas para trades vencedores)."
                )

            st.markdown("---")
            st.markdown("##### Psicologia e Processo")
            col_p1, col_p2 = st.columns(2)
            with col_p1:
                sentimento = st.selectbox("Sentimento", ["Normal", "Ganância", "Vingança", "Medo", "Hesitação", "Excesso de Confiança"])
            with col_p2:
                checklist_score = st.number_input("Checklist Operacional (1-8)", min_value=1, max_value=8, value=1)

            licao_do_dia = st.text_area("Lição / Observação do Trade")
            
            # Lógica de obrigatoriedade dinâmica
            print_req_config = config.print_obrigatorio if hasattr(config, 'print_obrigatorio') else "Não"
            is_required = False
            if print_req_config == "Sim":
                is_required = True
            elif print_req_config == "Apenas nos trades perdedores" and pnl_bruto < 0:
                is_required = True
            
            label_print = "Link da imagem/print"
            if is_required:
                label_print += " * (Obrigatório)"
            else:
                label_print += " (opcional)"
                
            imagem_url = st.text_input(label_print, help=f"Obrigatoriedade baseada na configuração: {print_req_config}")

            col_b1, col_b2, col_b3 = st.columns([1, 1, 1])
            with col_b2:
                submitted = st.form_submit_button("Lançar Trade", use_container_width=True)

        if submitted:
            if not ativo:
                st.error("O campo **Ativo** é obrigatório.")
            else:
                # Validação de Print Obrigatório
                print_req_config = config.print_obrigatorio if hasattr(config, 'print_obrigatorio') else "Não"
                if print_req_config == "Sim" and not imagem_url.strip():
                    st.error("O print do trade é obrigatório conforme suas configurações operacionais.")
                    st.stop()
                if print_req_config == "Apenas nos trades perdedores" and pnl_bruto < 0 and not imagem_url.strip():
                    st.error("O print do trade é obrigatório para trades perdedores conforme suas configurações operacionais.")
                    st.stop()

                try:
                    user_id = st.session_state.get('user_id')
                    active_account = get_active_account()
                    
                    if not user_id:
                        st.error("Usuário não autenticado.")
                    elif not active_account:
                        st.error("Nenhuma conta selecionada.")
                    else:
                        resultado_financeiro_liquido = pnl_bruto - taxas_fees
                        if valor_risco > 0:
                            resultado_r_calc = resultado_financeiro_liquido / valor_risco
                        else:
                            resultado_r_calc = 0.0
                        
                        status_be = "BE" if -0.2 <= resultado_r_calc <= 0.2 else None
                        
                        from database.firebase_manager import salvar_trade_firebase
                        
                        regra_acoes_dinamicas = get_user_rules()
                        
                        acao_resolvida = None
                        if motivo_stop in regra_acoes_dinamicas and motivo_stop:
                            acao_resolvida = regra_acoes_dinamicas[motivo_stop]
                        
                        novo_trade = dict(
                            conta_id=active_account.id,
                            data=str(trade_date),
                            ativo=ativo,
                            tipo=tipo,
                            setup=setup if setup else None,
                            resultado_r=resultado_r_calc,
                            status_be=status_be,
                            motivo_stop=motivo_stop if motivo_stop.strip() else None,
                            erro_comum=erro_comum if erro_comum.strip() else None,
                            licao_do_dia=licao_do_dia.strip() if licao_do_dia else None,
                            imagem_url=imagem_url.strip() if imagem_url else None,
                            acao=acao_resolvida,
                            importado_csv=0,
                            pnl_bruto=pnl_bruto,
                            taxas_fees=taxas_fees,
                            resultado_financeiro=resultado_financeiro_liquido,
                            mfe=float(mfe),
                            mae=float(mae) if (pnl_bruto > 0 and float(mae) > 0) else None,
                            session=session,
                            sentimento=sentimento,
                            checklist_score=int(checklist_score)
                        )
                        salvar_trade_firebase(user_id, novo_trade)
                        st.success(f"Trade de {ativo} guardado!")
                        time.sleep(0.5)
                        st.rerun()
                except Exception as e:
                    st.error(f"Erro: {e}")

    # --- 2. SECÇÃO DE IMPORTAÇÃO CSV ---
    with tab_csv:
        st.subheader("Importar CSV")
        st.info("Faça upload do arquivo position_history.csv extraído da sua corretora.")
        
        if "uploader_key" not in st.session_state:
            st.session_state.uploader_key = 0
        if "df_import" not in st.session_state:
            st.session_state.df_import = None

        uploaded = st.file_uploader(
            "Enviar arquivo CSV", 
            type=["csv"], 
            key=f"csv_uploader_{st.session_state.uploader_key}"
        )

        if uploaded is not None and st.session_state.df_import is None:
            try:
                trades_rows = _parse_csv_trades(uploaded, valor_risco)
                if trades_rows:
                    st.session_state.df_import = trades_rows
            except Exception as e:
                st.error(f"Erro ao processar CSV: {e}")

        if st.session_state.df_import:
            trades_rows = st.session_state.df_import
            st.success(f"✅ **{len(trades_rows)}** trades carregados na memória.")

            col_btn1, col_btn2, _ = st.columns([1, 1, 2])
            
            with col_btn1:
                if st.button("🚀 Processar e Salvar", type="primary", use_container_width=True):
                    progress_bar = st.progress(0.0, text="A importar...")
                    def _on_progress(p: float):
                        progress_bar.progress(p)

                    inseridos, falhas, duplicados = _import_csv_to_db(
                        trades_rows,
                        valor_risco,
                        progress_callback=_on_progress,
                    )
                    
                    progress_bar.empty()
                    st.session_state.df_import = None
                    st.cache_data.clear()
                    st.success(f"✅ {inseridos} trades importados!")
                    time.sleep(0.5)
                    st.rerun()

            with col_btn2:
                if st.button("🗑️ Excluir Arquivo", type="secondary", use_container_width=True):
                    st.session_state.df_import = None
                    st.session_state.uploader_key += 1
                    st.rerun()

    # --- 3. SECÇÃO INTEGRAÇÃO API ---
    with tab_api:
        st.subheader("Integração API")
        
        corretora = st.selectbox("Selecione a Corretora", ["Bitget", "Blofin", "Bybit", "Backpack"])
        
        if corretora in ["Bitget", "Blofin", "Bybit"]:
            st.info("⚠️ EM DESENVOLVIMENTO: Esta integração estará disponível em breve.")
        elif corretora == "Backpack":
            st.markdown("Sincronize as suas ordens executadas mais recentes (Fills) do Backpack Exchange.")
            api_key = st.text_input("API Key", type="password")
            api_secret = st.text_input("API Secret", type="password")
            limit = st.number_input("Quantidade de execuções a buscar", min_value=1, max_value=1000, value=10)
            
            if st.button("Sincronizar Trades", type="primary"):
                if not api_key or not api_secret:
                    st.error("Por favor, preencha a API Key e o Secret.")
                else:
                    try:
                        with st.spinner(f"Conectando à {corretora}..."):
                            fills = _fetch_backpack_fills(api_key, api_secret, limit=int(limit))
                            
                        if not fills:
                            st.info("Nenhuma execução encontrada.")
                        else:
                            st.success(f"Buscados {len(fills)} Fills. Implemente a lógica de integração.")
                    except Exception as e:
                        st.error(f"Erro na API {corretora}: {e}")
