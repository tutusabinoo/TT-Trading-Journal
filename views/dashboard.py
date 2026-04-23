import streamlit as st
import pandas as pd
import numpy as np
import plotly.express as px
import plotly.graph_objects as go
from datetime import date, datetime, timedelta
from fpdf import FPDF

from database.models import Trade
from modules.database_manager import get_active_account, get_config, get_valor_risco_usd, save_account_config, create_account, get_all_accounts, load_trades_df, update_trade, delete_trade, _import_csv_to_db, get_db_session
from sqlalchemy import select
from modules.logic_utils import _parse_csv_trades, _fetch_backpack_fills
from logic.calculator import compute_valor_risco_usd, get_accumulated_series, calculate_win_rate, calculate_expectancy, calculate_profit_factor, get_daily_pnl, calculate_max_drawdown, calculate_avg_mae_winners, calculate_avg_mfe_winners, calculate_avg_r_winners, calculate_avg_mfe_losers, calculate_exit_efficiency
from modules.rag_system import get_mentor_feedback, get_period_insights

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
def format_currency(value: float) -> str:
    """Formata valor em USD."""
    return f"${value:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")
def render_execucao_tab():
    """Página independente com abas internas para Checklist e Calculadora."""
    st.title(":material/bolt: Execução")
    st.caption("Filtre seu setup e calcule seu lote antes de abrir a ordem.")
    st.markdown("---")

    # Criando as sub-abas INTERNAS da página de Execução
    tab_check, tab_calc = st.tabs([":material/fact_check: Checklist de Entrada", ":material/calculate: Calculadora de Risco"])

    with tab_check:
        st.subheader("Auditoria de Probabilidade")
        
        # Divisão em duas colunas: Esquerda para as caixas, Direita para o Score
        col_list, col_score = st.columns([1.2, 1], gap="large")
        
        with col_list:
            criterios = [
                "Liquidez já capturada ou distante (PH/PL/DoL)",
                "Preço mitigando um POI (Order Block/Breaker/VA)",
                "Mudança de caráter na estrutura (CHoCH)",
                "Houve deslocamento institucional (Displacement)",
                "Confluência em Zona correta (Premium/Discount)",
                "Alvo de Liquidez interna/externa claro e definido",
                "Relação Risco/Retorno para o alvo mínima de 3:1",
                "Gatilho técnico confirmado em LTF (Execution Trigger)"
            ]
            
            pontos = 0
            for i, crit in enumerate(criterios):
                # Agora em coluna única à esquerda
                if st.checkbox(crit, key=f"exec_check_list_{i}"):
                    pontos += 1
        
        with col_score:
            nota = (pontos / 8) * 5
            estrelas = "⭐" * int(nota) + ("🌗" if (nota - int(nota)) >= 0.5 else "")
            
            # Container visual para o Score e Veredito
            with st.container(border=True):
                st.metric("Score do Trade", f"{nota:.1f} / 5.0")
                st.subheader(estrelas if estrelas else "🌑")
                
                if nota >= 4.5: 
                    st.success("Trade Perfeito (Alta Probabilidade)")
                elif nota >= 3.0: 
                    st.warning("Cenário de Probabilidade Média")
                else: 
                    st.error("Baixa Probabilidade (Aguarde o Setup)")
                
                if pontos < 8:
                    st.caption(f"Faltam {8 - pontos} critérios para o trade perfeito.")

    with tab_calc:
        st.subheader("Cálculo de Alavancagem e Posição")
        risco_fixo = get_valor_risco_usd()
        st.info(f"Seu Risco Fixo configurado: **{format_currency(risco_fixo)}**")

        with st.container(border=True):
            ativo_ref = st.text_input("Ativo", placeholder="Ex: BTC, ETH...", key="calc_ativo_nome")
            
            margem = st.number_input("Margem ($)", min_value=1.0, value=100.0, step=10.0, format="%.2f")
            
            st.markdown("---")
            c_ent, c_sl = st.columns(2)
            ent = c_ent.number_input("Preço de Entrada", min_value=0.0, value=0.0, format="%.2f", step=0.01)
            sl = c_sl.number_input("Preço de Stop Loss", min_value=0.0, value=0.0, format="%.2f", step=0.01)
            tp = st.number_input("Preço de Take Profit", min_value=0.0, value=0.0, format="%.2f", step=0.01)
            
            if ent > 0 and sl > 0 and ent != sl:
                diff_pct = abs(ent - sl) / ent
                posicao_nominal = risco_fixo / diff_pct
                alavancagem = int(posicao_nominal / margem)
                rr_real = abs(tp - ent) / abs(ent - sl) if abs(ent - sl) > 0 else 0

                st.divider()
                
                # --- UI DE CONFIRMAÇÃO (Aqui formatamos os milhares) ---
                st.markdown(f"### Confirmação de Execução: {ativo_ref}")
                
                # Criando um resumo visual com separadores de milhar formatados
                f_ent = f"{ent:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")
                f_sl = f"{sl:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")
                f_tp = f"{tp:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")
                
                st.write(f"**Entrada:** {f_ent} | **Stop Loss:** {f_sl} | **Take Profit:** {f_tp}")

                res1, res2, res3 = st.columns(3)
                res1.metric("Alavancagem", f"{alavancagem}x")
                res2.metric("Posição ($)", format_currency(posicao_nominal))
                res3.metric("R/R Real", f"{rr_real:.2f}R")
                
                if rr_real < 3:
                    st.error(f"Risco/Retorno de {rr_real:.2f}R está abaixo do plano (3:1)")
                else:
                    st.success("Risco/Retorno validado.")
            else:
                st.caption("Insira os valores para calcular.")
    st.markdown("---")
    st.caption("Nota: Os cálculos de alavancagem visam manter seu prejuízo limitado ao Risco Fixo, independente da margem usada.")
def generate_overview_pdf(df: pd.DataFrame, df_raw: pd.DataFrame, use_r: bool, valor_risco: float, is_monthly: bool, saldo_inicial: float, period_label: str) -> bytes:
    """Gera PDF de Visão Geral corrigindo erro de espaço horizontal."""
    pdf = FPDF(orientation="P", unit="mm", format="A4")
    pdf.set_margins(15, 15, 15) # Margens explícitas para evitar erros de cálculo
    pdf.add_page()
    
    # --- Cabeçalho ---
    pdf.set_font("helvetica", "B", 16)
    pdf.cell(0, 10, f"Relatorio de Performance - {period_label}", 0, 1, "C")
    pdf.set_font("helvetica", "", 10)
    pdf.cell(0, 8, f"Gerado em: {datetime.now().strftime('%d/%m/%Y %H:%M')}", 0, 1, "R")
    pdf.ln(5)

    if df.empty:
        pdf.cell(0, 10, "Nenhum trade registrado no periodo.", 0, 1, "C")
        return bytes(pdf.output())

    # --- Metricas ---
    total_trades = len(df)
    soma_r = df["resultado_r"].sum()
    lucro_total = soma_r * valor_risco
    win_rate = calculate_win_rate(df, use_r, valor_risco)
    exp = calculate_expectancy(df, use_r, valor_risco)
    pf = calculate_profit_factor(df, use_r, valor_risco)
    
    val_tot = f"{soma_r:.2f} R" if use_r else format_currency(lucro_total)
    val_wr = f"{win_rate:.1f}%" if win_rate is not None else "--"
    val_exp = f"{exp:.2f} R" if use_r and exp is not None else (format_currency(exp * valor_risco) if exp is not None else "--")
    val_pf = f"{pf:.2f}" if pf is not None else "--"
    
    crescimento_str = "--"
    if is_monthly and saldo_inicial > 0:
        cresc = (lucro_total / saldo_inicial) * 100.0
        crescimento_str = f"{cresc:+.2f}%"
    
    pdf.set_font("helvetica", "B", 12)
    pdf.cell(0, 10, "Resumo de Metricas", 0, 1, "L")
    pdf.set_font("helvetica", "", 11)
    
    metricas = [
        ("Total de Trades:", str(total_trades)),
        ("Lucro/Prejuizo:", val_tot),
        ("Win Rate:", val_wr),
        ("Expectativa:", val_exp),
        ("Profit Factor:", val_pf),
        ("Crescimento da Banca:", crescimento_str)
    ]
    
    for label, value in metricas:
        pdf.cell(60, 8, label, 0, 0)
        pdf.cell(50, 8, value, 0, 1)
    pdf.ln(5)

    # --- NOVA SEÇÃO: Métricas de Processo e Preço ---
    pdf.set_font("helvetica", "B", 12)
    pdf.cell(0, 10, "Metricas de Processo e Preco", 0, 1, "L")
    pdf.set_font("helvetica", "", 10)
    
    avg_mfe_w = calculate_avg_mfe_winners(df)
    avg_r_w = calculate_avg_r_winners(df)
    avg_mfe_l = calculate_avg_mfe_losers(df)
    avg_mae_w = calculate_avg_mae_winners(df)
    
    pdf.cell(60, 8, "MFE Medio (Vencedores):", 0, 0)
    pdf.cell(30, 8, f"{avg_mfe_w:.1f}R" if avg_mfe_w is not None else "--", 0, 0)
    pdf.cell(60, 8, "RR Medio (Vencedores):", 0, 0)
    pdf.cell(30, 8, f"{avg_r_w:.1f}R" if avg_r_w is not None else "--", 0, 1)
    
    pdf.cell(60, 8, "MFE Medio (Perdedores):", 0, 0)
    pdf.cell(30, 8, f"{avg_mfe_l:.1f}R" if avg_mfe_l is not None else "--", 0, 0)
    pdf.cell(60, 8, "MAE Medio (Vencedores):", 0, 0)
    pdf.cell(30, 8, f"{avg_mae_w:.1f}%" if avg_mae_w is not None else "--", 0, 1)
    pdf.ln(5)

    # Tabelas de Sentimento e Checklist
    col_label_w = 60
    col_val_w = 30
    
    # Sentimento
    pdf.set_font("helvetica", "B", 10)
    pdf.cell(col_label_w, 8, "Sentimento", 1, 0, "C")
    pdf.cell(col_val_w, 8, "Freq.", 1, 1, "C")
    pdf.set_font("helvetica", "", 10)
    
    df_sent = df[df["sentimento"].notna()]
    df_sent = df_sent[(df_sent["sentimento"].astype(str).str.strip() != "") & (df_sent["sentimento"] != "Não Registrado")]
    if not df_sent.empty:
        sent_counts = df_sent["sentimento"].value_counts().reset_index()
        for _, r in sent_counts.iterrows():
            pdf.cell(col_label_w, 8, str(r["sentimento"]), 1, 0, "L")
            pdf.cell(col_val_w, 8, f"{r['count']} trades", 1, 1, "C")
    else:
        pdf.cell(col_label_w + col_val_w, 8, "Sem dados de sentimento", 1, 1, "C")
    pdf.ln(5)

    # Checklist
    pdf.set_font("helvetica", "B", 10)
    pdf.cell(col_label_w, 8, "Score Checklist", 1, 0, "C")
    pdf.cell(col_val_w, 8, "RR Acumulado", 1, 1, "C")
    pdf.set_font("helvetica", "", 10)
    
    df_check = df[df["checklist_score"].notna() & (df["checklist_score"] > 0)]
    if not df_check.empty:
        check_grouped = df_check.groupby("checklist_score")["resultado_r"].sum().reset_index()
        for _, r in check_grouped.iterrows():
            pdf.cell(col_label_w, 8, f"Score {int(r['checklist_score'])}", 1, 0, "L")
            pdf.cell(col_val_w, 8, f"{r['resultado_r']:.2f}R", 1, 1, "C")
    else:
        pdf.cell(col_label_w + col_val_w, 8, "Sem dados de checklist", 1, 1, "C")
    pdf.ln(5)

    # --- Tabelas de Erros e Stops (Largura Fixa 180mm total) ---
    col_label_w_err = 100
    col_val_w_err = 30
    
    pdf.set_font("helvetica", "B", 12)
    pdf.cell(0, 10, "Analise de Erros", 0, 1, "L")
    
    # Erros Comuns
    pdf.set_font("helvetica", "B", 10)
    pdf.cell(col_label_w_err, 8, "Erro Comum", 1, 0, "C")
    pdf.cell(col_val_w_err, 8, "Freq.", 1, 1, "C")
    pdf.set_font("helvetica", "", 10)
    
    df_err = df[df["erro_comum"].notna() & (df["erro_comum"].astype(str).str.strip() != "")]
    if not df_err.empty:
        err_counts = df_err["erro_comum"].value_counts().head(5).reset_index()
        for _, row in err_counts.iterrows():
            pdf.cell(col_label_w_err, 8, str(row["erro_comum"])[:50], 1, 0, "L")
            pdf.cell(col_val_w_err, 8, str(row["count"]), 1, 1, "C")
    else:
        pdf.cell(col_label_w_err + col_val_w_err, 8, "Nenhum erro registrado", 1, 1, "C")
    pdf.ln(5)

    # Motivos de Stop
    pdf.set_font("helvetica", "B", 12)
    pdf.cell(0, 10, "Analise de Motivos de Stop", 0, 1, "L")
    
    pdf.set_font("helvetica", "B", 10)
    pdf.cell(col_label_w_err, 8, "Motivo", 1, 0, "C")
    pdf.cell(col_val_w_err, 8, "Freq.", 1, 1, "C")
    pdf.set_font("helvetica", "", 10)
    
    df_stop = df[df["motivo_stop"].notna() & (df["motivo_stop"].astype(str).str.strip() != "")]
    if not df_stop.empty:
        stop_counts = df_stop["motivo_stop"].value_counts().head(5).reset_index()
        for _, row in stop_counts.iterrows():
            pdf.cell(col_label_w_err, 8, str(row["motivo_stop"])[:50], 1, 0, "L")
            pdf.cell(col_val_w_err, 8, str(row["count"]), 1, 1, "C")
    else:
        pdf.cell(col_label_w_err + col_val_w_err, 8, "Nenhum motivo de stop registrado", 1, 1, "C")
    pdf.ln(5)

    # --- Ações Pendentes (Blindagem contra KeyError) ---
    pdf.set_font("helvetica", "B", 12)
    pdf.cell(0, 10, "Acoes Pendentes Corretivas", 0, 1, "L")
    pdf.set_font("helvetica", "", 9)
    
    # Criamos uma cópia para não mexer no DF original e garantimos as colunas
    df_pdf_pendente = df_raw.copy()
    
    if 'acao_concluida' not in df_pdf_pendente.columns:
        df_pdf_pendente['acao_concluida'] = 0 # Cria a coluna se não existir
    
    if 'acao' not in df_pdf_pendente.columns:
        df_pdf_pendente['acao'] = "" # Cria a coluna se não existir

    # Agora o filtro está seguro contra KeyError
    df_filtrado = df_pdf_pendente[
        (df_pdf_pendente["acao"].fillna("") != "") & 
        (df_pdf_pendente["acao"].fillna("") != "OK") & 
        (df_pdf_pendente["acao_concluida"].fillna(0).astype(int) == 0)
    ].sort_values("data", ascending=False).head(8)

    if df_filtrado.empty:
        pdf.cell(0, 8, "Nenhuma pendencia ativa.", 0, 1, "L")
    else:
        for _, row in df_filtrado.iterrows():
            data_str = pd.to_datetime(row['data']).strftime("%d/%m") if pd.notna(row['data']) else "??"
            ativo_val = str(row.get('ativo', 'Trade')).replace("_USDC_PERP", "")
            txt = f"[{data_str}] {ativo_val}: {row['acao']}"
            pdf.multi_cell(180, 6, txt, border=1, align="L")
            pdf.ln(1)

    # --- Performance por Ativo (Adicionado para completar o PDF) ---
    pdf.ln(5)
    pdf.set_font("helvetica", "B", 12)
    pdf.cell(0, 10, "Top 5 Ativos (PnL)", 0, 1, "L")
    pdf.set_font("helvetica", "B", 10)
    pdf.cell(80, 8, "Ativo", 1, 0, "C")
    pdf.cell(50, 8, "Resultado", 1, 1, "C")
    pdf.set_font("helvetica", "", 10)
    
    df_ativos = df.groupby("ativo")["resultado_r"].sum().sort_values(ascending=False).head(5).reset_index()
    for _, row in df_ativos.iterrows():
        val = f"{row['resultado_r']:.2f} R" if use_r else format_currency(row['resultado_r'] * valor_risco)
        ativo_val = str(row["ativo"]).replace("_USDC_PERP", "")
        pdf.cell(80, 8, ativo_val, 1, 0, "L")
        pdf.cell(50, 8, val, 1, 1, "C")

    # --- NOVA SEÇÃO: Notas e Lições do Período ---
    pdf.add_page()
    pdf.set_font("helvetica", "B", 14)
    # Título centralizado ou lateral
    tit_lic = "Notas e Licoes do Periodo"
    try: tit_lic = "Notas e Lições do Período".encode('latin-1', 'replace').decode('latin-1')
    except: pass
    pdf.cell(0, 10, tit_lic, 0, 1, "L")
    pdf.ln(2)

    df_lic = df[df["licao_do_dia"].notna()].copy()
    df_lic = df_lic[df_lic["licao_do_dia"].astype(str).str.strip() != ""]
    
    if not df_lic.empty:
        # Limpeza de dados (conforme solicitado: NaN ou - -> "")
        df_lic = df_lic.fillna("")
        df_lic = df_lic.replace("-", "")
        
        # Usando a mesma lógica de construção de tabela do Histórico para evitar sobreposição
        pdf.set_font("helvetica", "", 9)
        
        lab_lic = "Lição (Aprendizado)"
        try: lab_lic = "Lição (Aprendizado)".encode('latin-1', 'replace').decode('latin-1')
        except: pass

        # Larguras: Data (25), Ativo (30), Lição (135) = 190mm total
        # Removido borders_layout para evitar AttributeError em certas versões do fpdf2
        with pdf.table(
            col_widths=(25, 30, 135),
            text_align=("CENTER", "CENTER", "LEFT"),
            v_align="TOP",
            line_height=7,
            first_row_as_headings=True,
            cell_fill_color=245,
            cell_fill_mode="ROWS",
            padding=2
        ) as table:
            # Header Row
            header = table.row()
            header.cell("Data")
            header.cell("Ativo")
            header.cell(lab_lic)
            
            # Data Rows
            for _, r in df_lic.iterrows():
                try:
                    val_data = r["data"]
                    d_str = pd.to_datetime(val_data).strftime("%d/%m") if pd.notna(val_data) and str(val_data) != "" else ""
                except:
                    d_str = ""
                    
                ativo_nome = str(r.get("ativo", ""))
                licao_txt = str(r.get("licao_do_dia", "")).strip()

                row = table.row()
                row.cell(d_str)
                row.cell(ativo_nome)
                row.cell(licao_txt)
    else:
        pdf.cell(0, 8, "Nenhuma licao registrada no periodo filtrado.", 0, 1, "L")

    return bytes(pdf.output())
def render_summary_cards(
    df: pd.DataFrame, use_r: bool = True, valor_risco_usd: float | None = None
) -> None:
    """Renderiza cards: Total R/USD, Win Rate, Expectancy (100% dinâmico)."""
    if valor_risco_usd is None:
        valor_risco_usd = get_valor_risco_usd()

    if df.empty:
        total_val = "0R" if use_r else "$0.00"
        win_rate_text = "--"
        metric_text = "--"
        pnl_class = ""
        exp_class = ""
    else:
        # Reatividade: calcula a soma baseada no R e multiplica pelo risco atual
        soma_r = df["resultado_r"].sum()
        total_val = f"{soma_r:.1f}R" if use_r else format_currency(soma_r * valor_risco_usd)
        
        wr = calculate_win_rate(df, use_r=use_r, valor_risco_usd=valor_risco_usd)
        win_rate_text = f"{wr:.1f}%" if wr is not None else "--"
        exp = calculate_expectancy(df, use_r=use_r, valor_risco_usd=valor_risco_usd)
            
        metric_text = (
            f"{exp:.2f}R"
            if use_r and exp is not None
            else (format_currency(exp * valor_risco_usd) if exp is not None else "--")
        )

    col1, col2, col3 = st.columns(3)
    label_total = "Total Acumulado (R)" if use_r else "Lucro Total (USD)"
    label_metric = "Expectativa (R)" if use_r else "Expectativa (USD)"

    with col1:
        st.markdown(f"**:material/trending_up: {label_total}**")
        if df.empty:
            st.metric(label="Total", value=total_val, label_visibility="collapsed")
        else:
            delta_val = f"{soma_r:.2f}R" if use_r else format_currency(soma_r * valor_risco_usd)
            st.metric(label="Total", value=total_val, delta=delta_val, label_visibility="collapsed")
            
    with col2:
        st.markdown(f"**:material/track_changes: Win Rate**")
        st.metric(label="Win Rate", value=win_rate_text, label_visibility="collapsed")
        
    with col3:
        st.markdown(f"**:material/account_balance_wallet: {label_metric}**")
        if df.empty or exp is None:
            st.metric(label="Expectativa", value=metric_text, label_visibility="collapsed")
        else:
            delta_exp = f"{exp:.2f}R" if use_r else format_currency(exp * valor_risco_usd)
            st.metric(label="Expectativa", value=metric_text, delta=delta_exp, label_visibility="collapsed")

def render_equity_charts(
    df: pd.DataFrame, valor_risco_usd: float | None = None, initial_balance: float = 0.0, start_date=None
) -> None:
    """Exibe os gráficos divididos: RR (sempre 0 como âncora) e Patrimonial $ (condicional)."""
    if valor_risco_usd is None:
        valor_risco_usd = get_valor_risco_usd()

    if df.empty:
        st.info("Nenhum trade lançado ainda para exibir a curva de capital.")
        return

    # Gráfico 1: RR Acumulado (Começa do 0)
    series_rr = get_accumulated_series(
        df, use_r=True, valor_risco_usd=valor_risco_usd, initial_balance=0.0, start_date=start_date
    )
    
    st.subheader("Curva de Capital (RR)")
    
    fig_rr = go.Figure()

    fig_rr.add_trace(
        go.Scatter(
            x=series_rr["data"],
            y=series_rr["acumulado"],
            mode="lines",
            line=dict(color="#60B4FF", width=3, shape="spline", smoothing=1.3),
            fill="tozeroy",
            fillcolor="rgba(96, 180, 255, 0.1)",
            name="RR",
            hovertemplate="Data: %{x} | Lucro Acumulado: %{y:.2f}R<extra></extra>"
        )
    )

    fig_rr.update_layout(
        template="plotly_dark",
        margin=dict(l=0, r=0, t=20, b=0),
        plot_bgcolor="rgba(0,0,0,0)",
        paper_bgcolor="rgba(0,0,0,0)",
        showlegend=False,
        hovermode="x unified",
        hoverlabel=dict(bgcolor="#1a1e23", font_size=13, font_family="Inter, sans-serif"),
        xaxis=dict(
            showgrid=False, zeroline=False, showline=False,
            zerolinewidth=0,
            tickfont=dict(color="#718096", family="Inter, sans-serif"),
            title=""
        ),
        yaxis=dict(
            showgrid=False, zeroline=False, showline=False,
            zerolinewidth=0,
            tickfont=dict(color="#718096", family="Inter, sans-serif"),
            title=""
        )
    )
    st.plotly_chart(fig_rr, use_container_width=True, config={'displayModeBar': False})

    # Gráfico 2: Evolução Patrimonial em $
    if st.checkbox("Mostrar Saldo em $", value=False):
        series_usd = get_accumulated_series(
            df, use_r=False, valor_risco_usd=valor_risco_usd, initial_balance=initial_balance, start_date=start_date
        )
        
        st.subheader("Evolução Patrimonial ($)")
        
        fig_usd = go.Figure()

        fig_usd.add_trace(
            go.Scatter(
                x=series_usd["data"],
                y=series_usd["acumulado"],
                mode="lines",
                line=dict(color="#60B4FF", width=3, shape="spline", smoothing=1.3),
                fill="tozeroy",
                fillcolor="rgba(96, 180, 255, 0.1)",
                name="USD",
                hovertemplate="Data: %{x} | Saldo: $%{y:,.2f}<extra></extra>"
            )
        )

        fig_usd.update_layout(
            template="plotly_dark",
            margin=dict(l=0, r=0, t=20, b=0),
            plot_bgcolor="rgba(0,0,0,0)",
            paper_bgcolor="rgba(0,0,0,0)",
            showlegend=False,
            hovermode="x unified",
            hoverlabel=dict(bgcolor="#1a1e23", font_size=13, font_family="Inter, sans-serif"),
            xaxis=dict(
                showgrid=False, zeroline=False, showline=False,
                zerolinewidth=0,
                tickfont=dict(color="#718096", family="Inter, sans-serif"),
                title=""
            ),
            yaxis=dict(
                showgrid=False, zeroline=False, showline=False,
                zerolinewidth=0,
                tickfont=dict(color="#718096", family="Inter, sans-serif"),
                title="",
                tickformat="$,.0f"
            )
        )
        st.plotly_chart(fig_usd, use_container_width=True, config={'displayModeBar': False})

def render_setup_performance(
    df: pd.DataFrame, use_r: bool = True, valor_risco_usd: float | None = None
) -> None:
    """Mostra performance por setup em R ou USD (dinâmico)."""
    if valor_risco_usd is None:
        valor_risco_usd = get_valor_risco_usd()

    if df.empty:
        st.info("Nenhum trade lançado ainda para analisar os setups.")
        return

    col = "resultado_r" if use_r else "resultado_financeiro"
    # Adicionamos a coluna USD atualizada antes de agrupar se for visualizar em USD
    df_work = df.copy()
    if not use_r:
        df_work["resultado_financeiro"] = df_work["resultado_r"] * valor_risco_usd
        
    grouped = (
        df_work.groupby("setup", dropna=False)[col]
        .sum()
        .reset_index()
        .sort_values(col, ascending=False)
    )
    grouped["setup"] = grouped["setup"].fillna("Sem setup")
    y_label = "Resultado (R)" if use_r else "Resultado (USD)"

    fig = px.bar(
        grouped,
        x="setup",
        y=col,
        labels={"setup": "Setup", col: y_label},
        text_auto=".2f",
    )
    fig.update_layout(template="plotly_dark", margin=dict(l=10, r=10, t=30, b=10), xaxis=dict(showgrid=False), yaxis=dict(showgrid=False))
    st.plotly_chart(fig, use_container_width=True)

def render_profitable_assets(
    df: pd.DataFrame, use_r: bool = True, valor_risco_usd: float | None = None
) -> None:
    """Mostra os ativos mais lucrativos em gráfico de barras horizontais."""
    if valor_risco_usd is None:
        valor_risco_usd = get_valor_risco_usd()

    if df.empty:
        return

    col = "resultado_r" if use_r else "resultado_financeiro"
    df_work = df.copy()
    if not use_r:
        df_work["resultado_financeiro"] = df_work["resultado_r"] * valor_risco_usd
        
    grouped = (
        df_work.groupby("ativo", dropna=False)[col]
        .sum()
        .reset_index()
        .sort_values(col, ascending=True)  # ascending for horizontal bar chart
    )
    grouped["ativo"] = grouped["ativo"].replace("", "Desconhecido").fillna("Desconhecido")
    x_label = "Resultado (R)" if use_r else "Resultado (USD)"

    fig = px.bar(
        grouped,
        x=col,
        y="ativo",
        orientation="h",
        labels={"ativo": "Ativo", col: x_label},
        title="Ativos mais Lucrativos",
        text_auto=".2f",
    )
    fig.update_layout(template="plotly_dark", margin=dict(l=10, r=10, t=30, b=10), xaxis=dict(showgrid=False), yaxis=dict(showgrid=False))
    st.plotly_chart(fig, use_container_width=True)

def render_performance_calendar(
    df: pd.DataFrame, use_r: bool = True, valor_risco_usd: float | None = None, is_monthly_mode: bool = False, initial_balance: float = 0.0
) -> None:
    """Calendário estilo GitHub: dias verdes (ganho) e vermelhos (perda)."""
    if valor_risco_usd is None:
        valor_risco_usd = get_valor_risco_usd()

    st.subheader(":material/monitoring: Resumo de Performance")
    if df.empty:
        st.info("Nenhum trade lançado ainda.")
        return

    daily = get_daily_pnl(df, use_r=use_r, valor_risco_usd=valor_risco_usd)
    daily["data"] = pd.to_datetime(daily["data"])

    # Agrupar por mês/ano e exibir
    daily["ano"] = daily["data"].dt.year
    daily["mes"] = daily["data"].dt.month

    anos = sorted(daily["ano"].unique(), reverse=True)
    for ano in anos[:3]:  # últimos 3 anos
        st.markdown(f"**{ano}**")
        dados_ano = daily[daily["ano"] == ano]
        meses = sorted(dados_ano["mes"].unique())
        html_rows = []
        for mes in meses:
            dados_mes = dados_ano[dados_ano["mes"] == mes]
            cells = []
            unit = "R" if use_r else "USD"
            saldo_banca = initial_balance
            for _, row in dados_mes.iterrows():
                cls = "calendar-win" if row["pnl"] > 0.01 else ("calendar-loss" if row["pnl"] < -0.01 else "calendar-neutral")
                
                size = "2.5rem" if is_monthly_mode else "1.4rem"
                font_size = "14px" if is_monthly_mode else "10px"
                weight = "bold" if is_monthly_mode else "normal"
                
                if not use_r and is_monthly_mode:
                    saldo_banca += row["pnl"]
                    hover_text = f"PnL: {row['pnl']:.2f}{unit} | Banca: {saldo_banca:.2f}{unit}"
                elif not use_r and initial_balance > 0:
                    saldo_banca += row["pnl"]
                    hover_text = f"PnL: {row['pnl']:.2f}{unit} | Banca: {saldo_banca:.2f}{unit}"
                else:
                    hover_text = f"PnL: {row['pnl']:.2f}{unit}"
                
                cells.append(
                    f'<span class="calendar-cell {cls}" style="width:{size}; height:{size}; display:inline-flex; align-items:center; justify-content:center; color:white; font-size:{font_size}; font-weight:{weight}; border-radius:4px;" title="{row["data"].strftime("%Y-%m-%d")} | '
                    f'{hover_text}">{row["pnl"]:.1f}</span>'
                )
            first_date = dados_mes["data"].iloc[0]
            html_rows.append(
                f'<div>{first_date.strftime("%b")}: {" ".join(cells)}</div>'
            )
        st.markdown("".join(html_rows), unsafe_allow_html=True)
        st.markdown("")

    st.caption("🟢 Ganho | 🔴 Perda — hover para ver PnL")

def render_rr_metrics(df: pd.DataFrame, use_r: bool = True, valor_risco_usd: float | None = None) -> None:
    """Métricas e gráfico de Fator RR."""
    if df.empty:
        return
    st.subheader("Análise de R:R")
    
    total_trades = len(df)
    soma_r = df["resultado_r"].sum()
    rr_medio = soma_r / total_trades if total_trades > 0 else 0
    
    r_necessario = ((2.0 * (total_trades + 10)) - soma_r) / 10.0
    
    if r_necessario > 5.0 and total_trades > 0:
        r_necessario_50 = ((2.0 * (total_trades + 50)) - soma_r) / 50.0
        val_meta = r_necessario_50
        lbl_meta = "Para Meta 2.0 (Próx. 50 trades)"
        sub_meta = "O R necessário para 10 trades é irreal. Meta estendida para 50 trades."
    else:
        val_meta = r_necessario
        lbl_meta = "Para Meta 2.0 (Próx. 10 trades)"
        sub_meta = "R Médio necessário nos próximos 10 trades."
        
    c1, c2 = st.columns(2)
    with c1:
        st.markdown(
            f"""
            <div class="metric-card">
                <div class="metric-label">Fator RR</div>
                <div class="metric-value">{rr_medio:.2f}R</div>
                <div class="metric-subvalue">RR Médio de todas suas operações</div>
            </div>
            """,
            unsafe_allow_html=True,
        )
    with c2:
        st.markdown(
            f"""
            <div class="metric-card">
                <div class="metric-label">{lbl_meta}</div>
                <div class="metric-value">{val_meta:.2f}R</div>
                <div class="metric-subvalue">{sub_meta}</div>
            </div>
            """,
            unsafe_allow_html=True,
        )

def mark_acao_concluida(trade_id: str, checked: bool) -> None:
    """Atualiza o DB instantaneamente quando o checkbox for modificado."""
    status = 1 if checked else 0
    update_trade(trade_id, acao_concluida=status)

def render_error_analysis(df: pd.DataFrame, df_global: pd.DataFrame) -> None:
    """Análise de Erros e Motivos de Stop."""
    if df.empty and df_global.empty:
        return
        
    st.subheader(":material/insights: Análise Detalhada (Todo o Período)")
    
    with st.container():
        # Coerção forte para string para evitar que vazios ou 'None' passem no filtro
        df_err = df[df["erro_comum"].notna()]
        df_err = df_err[df_err["erro_comum"].astype(str).str.strip() != ""]
        if not df_err.empty:
            erros_counts = df_err["erro_comum"].value_counts().reset_index()
            erros_counts.columns = ["Erro", "Contagem"]
            fig_err = px.pie(
                erros_counts, names="Erro", values="Contagem", title="Erros Comuns", hole=0.5,
                color_discrete_sequence=['#60B4FF', '#8884D8', '#82CA9D', '#FFBB28']
            )
            fig_err.update_traces(
                textposition='outside', 
                textinfo='label+percent',
                textfont=dict(color="#E2E8F0", family="sans-serif"),
                marker=dict(line=dict(color='#0E1117', width=2)),
                hovertemplate='Categoria: %{label} | Total: %{value} trades | (%{percent:.1%})<extra></extra>'
            )
            fig_err.update_layout(
                template="plotly_dark", 
                margin=dict(l=20, r=20, t=40, b=20),
                height=450,
                showlegend=False,
                paper_bgcolor='rgba(0,0,0,0)',
                plot_bgcolor='rgba(0,0,0,0)'
            )
            st.plotly_chart(fig_err, use_container_width=True)
        else:
            st.info("Nenhum erro comum registrado.")
                
    with st.container():
        df_stop = df[df["motivo_stop"].notna()]
        df_stop = df_stop[df_stop["motivo_stop"].astype(str).str.strip() != ""]
        if not df_stop.empty:
            stops_counts = df_stop["motivo_stop"].value_counts().reset_index()
            stops_counts.columns = ["Motivo", "Contagem"]
            fig_stop = px.pie(
                stops_counts, names="Motivo", values="Contagem", title="Motivos de Stop", hole=0.5,
                color_discrete_sequence=['#60B4FF', '#8884D8', '#82CA9D', '#FFBB28']
            )
            fig_stop.update_traces(
                textposition='outside', 
                textinfo='label+percent',
                textfont=dict(color="#E2E8F0", family="sans-serif"),
                marker=dict(line=dict(color='#0E1117', width=2)),
                hovertemplate='Categoria: %{label} | Total: %{value} trades | (%{percent:.1%})<extra></extra>'
            )
            fig_stop.update_layout(
                template="plotly_dark", 
                margin=dict(l=20, r=20, t=40, b=20),
                height=450,
                showlegend=False,
                paper_bgcolor='rgba(0,0,0,0)',
                plot_bgcolor='rgba(0,0,0,0)'
            )
            st.plotly_chart(fig_stop, use_container_width=True)
        else:
            st.info("Nenhum motivo de stop registrado.")
            
    # Gestão de Penalidades (Ações Devidas) - Escopo Global
    st.subheader("Ações Pendentes Globais (Penalidades)")
    
    df_panel = df_global.copy()
    if 'acao_concluida' not in df_panel.columns:
        df_panel['acao_concluida'] = 0
    else:
        df_panel['acao_concluida'] = df_panel['acao_concluida'].fillna(0).astype(int)
        
    if 'acao' not in df_panel.columns:
        df_panel['acao'] = None
        
    df_panel["Ação"] = df_panel["acao"].fillna("")
    
    # Filtrar apenas o que importa (Ação != OK, != vazio e não concluída)
    df_pendente = df_panel[
        (df_panel["Ação"] != "") &
        (df_panel["Ação"] != "OK") &
        (df_panel["acao_concluida"] == 0)
    ].sort_values("data", ascending=False)
    
    if df_pendente.empty:
        st.success("Tudo limpo! Nenhuma penalidade ou ação corretiva pendente no momento.")
    else:
        st.caption("Marque as ações concluídas abaixo. Isso reflete seu progresso de melhoria contínua.")
        for _, row in df_pendente.iterrows():
            tid = str(row.get("id", "")) if pd.notna(row.get("id")) else ""
            if not tid: 
                continue
                
            ativo = row.get("ativo", "Ativo")
            data_raw = row.get("data")
            if pd.notna(data_raw):
                data_t = pd.to_datetime(data_raw).strftime("%d/%m/%Y")
            else:
                data_t = "Data Desconhecida"
                
            acao = row.get("Ação", "---")
            
            # Checkbox com callback imediato
            st.checkbox(
                f"Trade **{ativo}** em {data_t}: `{acao}`", 
                value=False,
                key=f"penalty_{tid}",
                on_change=mark_acao_concluida,
                args=(tid, True) # Callback parameters -> always setting to True since check fires it
            )

    st.markdown("---")
    st.subheader(":material/menu_book: Diário de Lições Recentes")
    
    df_licoes = df_global.copy()
    if "licao_do_dia" in df_licoes.columns:
        df_licoes = df_licoes[df_licoes["licao_do_dia"].notna()]
        df_licoes = df_licoes[df_licoes["licao_do_dia"].astype(str).str.strip() != ""]
        
        if not df_licoes.empty:
            if "data" in df_licoes.columns:
                df_licoes["data_ord"] = pd.to_datetime(df_licoes["data"], errors="coerce")
                df_licoes = df_licoes.sort_values("data_ord", ascending=False)
                
            df_licoes = df_licoes.head(5)
            
            for index, row in df_licoes.iterrows():
                tid = str(row.get("id", index))
                ativo_licao = str(row.get("ativo", "Ativo")).replace("_USDC_PERP", "")
                data_raw_licao = row.get("data")
                data_t_licao = pd.to_datetime(data_raw_licao).strftime("%d/%m/%Y") if pd.notna(data_raw_licao) else "??"
                licao_texto = str(row["licao_do_dia"]).strip()
                
                with st.chat_message("lesson", avatar=":material/filter_list:"):
                    st.markdown(f"**{ativo_licao}** | {data_t_licao}")
                    st.write(f"*{licao_texto}*")
                    
                    feedback_key = f"mentor_feedback_{tid}"
                    feedback_banco = row.get("mentor_feedback")
                    
                    feedback_atual = None
                    if feedback_banco and pd.notna(feedback_banco) and str(feedback_banco).strip():
                        feedback_atual = feedback_banco
                    elif feedback_key in st.session_state:
                        feedback_atual = st.session_state[feedback_key]
                        
                    if feedback_atual:
                        with st.chat_message("assistant", avatar=":material/smart_toy:"):
                             st.write(feedback_atual)
                    else:
                        if st.button("Sugestão do Mentor", key=f"btn_mentor_{tid}"):
                            with st.spinner("O Mentor está analisando sua lição..."):
                                user_id = st.session_state.get("user_id")
                                res = get_mentor_feedback(licao_texto, user_id, tid)
                                if res["success"]:
                                    st.session_state[feedback_key] = res["message"]
                                    st.toast("Crédito consumido com sucesso", icon="✅")
                                    st.rerun()
                                else:
                                    st.error(res["message"])
        else:
            st.caption("Nenhuma lição registrada ainda. Que tal anotar seu maior aprendizado no próximo trade?")
    else:
        st.caption("Nenhuma lição registrada ainda. Que tal anotar seu maior aprendizado no próximo trade?")

def render_time_analysis(df: pd.DataFrame, use_r: bool = True, valor_risco_usd: float | None = None) -> None:
    """Performance por Dia da Semana."""
    if valor_risco_usd is None:
        valor_risco_usd = get_valor_risco_usd()
        
    if df.empty:
        return
        
    st.subheader("Performance por Dia da Semana")
    
    df_time = df.copy()
    df_time["data"] = pd.to_datetime(df_time["data"])
    df_time["dia_semana"] = df_time["data"].dt.day_name()
    
    dias_map = {
        "Monday": "Segunda", "Tuesday": "Terça", "Wednesday": "Quarta",
        "Thursday": "Quinta", "Friday": "Sexta", "Saturday": "Sábado", "Sunday": "Domingo"
    }
    df_time["dia_semana"] = df_time["dia_semana"].map(dias_map)
    ordem_dias = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"]
    
    col_pnl = "resultado_r" if use_r else "resultado_financeiro"
    if not use_r and col_pnl not in df_time.columns:
        df_time[col_pnl] = df_time["resultado_r"] * valor_risco_usd

    y_label = "PnL (R)" if use_r else "PnL (USD)"

    # Agrupamento e Reindexação
    grouped_dia = df_time.groupby("dia_semana")[col_pnl].sum().reindex(ordem_dias).fillna(0).reset_index()
    
    # Gráfico em largura total
    fig_dia = px.bar(
        grouped_dia, 
        x="dia_semana", 
        y=col_pnl, 
        labels={"dia_semana": "Dia da Semana", col_pnl: y_label},
        title="PnL por Dia da Semana", 
        text_auto=".1f",
        color_discrete_sequence=["#60B4FF"]
    )
    
    fig_dia.update_layout(
        template="plotly_dark", 
        margin=dict(l=10, r=10, t=40, b=10),
        xaxis=dict(showgrid=False, title=""),
        yaxis=dict(showgrid=False, title=y_label),
        paper_bgcolor='rgba(0,0,0,0)',
        plot_bgcolor='rgba(0,0,0,0)'
    )
    
    st.plotly_chart(fig_dia, use_container_width=True, config={'displayModeBar': False})
    st.markdown("<br>", unsafe_allow_html=True)


def render_session_analysis(df: pd.DataFrame, use_r: bool = True, valor_risco_usd: float | None = None) -> None:
    """Performance por Sessão Operacional com cores condicionais."""
    if valor_risco_usd is None:
        valor_risco_usd = get_valor_risco_usd()
        
    if df.empty:
        return
        
    st.subheader("Performance por Sessão")
    
    # Filtro: Exibir apenas sessões definidas
    df_sess = df.copy()
    if "session" not in df_sess.columns:
        return # Nada para exibir se a coluna não existir
        
    # Filtrar sessões que não são Ásia, Europa ou NY
    valid_sessions = ["Ásia", "Europa", "Nova York (NY)"]
    df_sess = df_sess[df_sess["session"].isin(valid_sessions)]
    
    if df_sess.empty:
        return

    col_pnl = "resultado_r" if use_r else "resultado_financeiro"
    if not use_r and col_pnl not in df_sess.columns:
        df_sess[col_pnl] = df_sess["resultado_r"] * valor_risco_usd

    y_label = "PnL (R)" if use_r else "PnL (USD)"

    # Agrupamento e Reindex para garantir Eixo X estático
    valid_sessions = ["Ásia", "Europa", "Nova York (NY)"]
    grouped_sess = df_sess.groupby("session")[col_pnl].sum().reset_index()
    
    # Transformar em índice e reindexar para incluir todas as sessões válidas
    grouped_sess = grouped_sess.set_index("session").reindex(valid_sessions).fillna(0.0).reset_index()
    
    # Ordenação lógica das sessões
    grouped_sess["session"] = pd.Categorical(grouped_sess["session"], categories=valid_sessions, ordered=True)
    grouped_sess = grouped_sess.sort_values("session").reset_index(drop=True)
    
    fig_sess = px.bar(
        grouped_sess, 
        x="session", 
        y=col_pnl, 
        labels={"session": "Sessão", col_pnl: y_label},
        title="PnL por Sessão Operacional", 
        text_auto=".1f",
        color_discrete_sequence=["#60B4FF"],
        category_orders={"session": valid_sessions}
    )
    
    fig_sess.update_layout(
        template="plotly_dark", 
        margin=dict(l=10, r=10, t=40, b=10),
        xaxis=dict(showgrid=False, title=""),
        yaxis=dict(showgrid=False, title=y_label),
        paper_bgcolor='rgba(0,0,0,0)',
        plot_bgcolor='rgba(0,0,0,0)',
        showlegend=False
    )
    
    st.plotly_chart(fig_sess, use_container_width=True, config={'displayModeBar': False})
    st.markdown("<br>", unsafe_allow_html=True)


def render_process_analysis(df: pd.DataFrame) -> None:
    """Seção de Análise de Processo: Métricas de Preço e Sentimento."""
    
    # --- DEFESA DE UI (GARANTIRA QUE COLUNAS EXISTAM) ---
    for col in ["mfe", "mae", "checklist_score"]:
        if col not in df.columns:
            df[col] = 0.0
    if "sentimento" not in df.columns:
        df["sentimento"] = "Normal"

    st.header("Métricas de Preço e Sentimento")
    
    col_m1, col_m2, col_m3 = st.columns(3)
    
    avg_mfe_w = calculate_avg_mfe_winners(df)
    avg_r_w = calculate_avg_r_winners(df)
    avg_mfe_l = calculate_avg_mfe_losers(df)
    avg_mae_w = calculate_avg_mae_winners(df)
    
    with col_m1:
        # Bloco MFE Vencedores
        with st.container(border=True):
            st.markdown("**MFE Vencedores**")
            c1, c2 = st.columns(2)
            c1.metric("MFE Médio", f"{avg_mfe_w:.1f}R" if avg_mfe_w is not None else "N/A")
            c2.metric("RR Médio", f"{avg_r_w:.1f}R" if avg_r_w is not None else "N/A")
            st.caption("Potencial Max vs Lucro Real")
            
    with col_m2:
        # Bloco MFE Perdedores
        with st.container(border=True):
            st.markdown("**MFE Perdedores**")
            st.metric("MFE Médio", f"{avg_mfe_l:.1f}R" if avg_mfe_l is not None else "N/A")
            st.caption("Quanto 'andou' antes de stopar")
            
    with col_m3:
        # Bloco MAE (Calor)
        with st.container(border=True):
            st.markdown("**MAE**")
            st.metric(
                "MAE Médio", 
                f"{avg_mae_w:.1f}%" if avg_mae_w is not None else "N/A",
                help="Representa o Nível de Retração Médio (Fibo/Unit) que o preço atingiu contra a sua entrada antes de fechar em lucro."
            )
            st.caption("Nível de Retração Médio")
            
    st.markdown("<br>", unsafe_allow_html=True)
    
    col_c1, col_c2 = st.columns(2)
    
    with col_c1:
        # Distribuição de Sentimento
        df_sent = df[df["sentimento"].notna()]
        df_sent = df_sent[df_sent["sentimento"].astype(str).str.strip() != ""]
        # Filtrar trades antigos não registrados
        df_sent = df_sent[df_sent["sentimento"] != "Não Registrado"]
        
        if not df_sent.empty:
            sent_counts = df_sent["sentimento"].value_counts().reset_index()
            sent_counts.columns = ["Sentimento", "Contagem"]
            fig_sent = px.pie(
                sent_counts, names="Sentimento", values="Contagem", title="Distribuição de Sentimento", hole=0.4,
                color_discrete_sequence=px.colors.qualitative.Pastel
            )
            fig_sent.update_layout(template="plotly_dark", margin=dict(l=10, r=10, t=40, b=10), showlegend=True, paper_bgcolor='rgba(0,0,0,0)', plot_bgcolor='rgba(0,0,0,0)')
            st.plotly_chart(fig_sent, use_container_width=True)
        else:
            st.info("Nenhum sentimento registrado.")
            
    with col_c2:
        # Performance por Checklist (Soma RR)
        # Filtramos scores que sejam NaN ou exatamente 0 (indicativo de trade não trackeado)
        df_check = df[df["checklist_score"].notna() & (df["checklist_score"] > 0)]
        
        if not df_check.empty:
            # Garantir que temos os scores de 1 a 8 mesmo se vazios
            all_scores = pd.DataFrame({"checklist_score": range(1, 9)})
            check_grouped = df_check.groupby("checklist_score")["resultado_r"].sum().reset_index()
            check_grouped = pd.merge(all_scores, check_grouped, on="checklist_score", how="left").fillna(0)
            
            fig_check = px.bar(
                check_grouped, x="checklist_score", y="resultado_r", 
                title="Performance por Checklist (RR Acumulado)",
                labels={"checklist_score": "Score do Checklist", "resultado_r": "RR Acumulado (Soma)"},
                color="resultado_r", color_continuous_scale="RdYlGn",
                text_auto=".1f"
            )
            fig_check.update_layout(
                template="plotly_dark", 
                margin=dict(l=10, r=10, t=40, b=10), 
                paper_bgcolor='rgba(0,0,0,0)', 
                plot_bgcolor='rgba(0,0,0,0)',
                xaxis=dict(
                    tickmode='linear',
                    tick0=1,
                    dtick=1,
                    range=[0.5, 8.5],
                    title="Score do Checklist"
                ),
                yaxis=dict(title="RR Acumulado")
            )
            st.plotly_chart(fig_check, use_container_width=True)
        else:
            st.info("Dados de checklist insuficientes.")

def render_trade_gallery(df: pd.DataFrame) -> None:
    """Galeria de Trades (Trade Replay). Exibição em Grade (3 colunas) ordenada cronologicamente."""
    if df.empty:
        return
        
    st.subheader("Visualizar Trades do Período (Grade)")
    
    # 1. Ordenação Cronológica (mais recente pro mais antigo)
    if "data" in df.columns:
        df = df.copy()
        df["data"] = pd.to_datetime(df["data"], errors='coerce')
        df = df.sort_values(by="data", ascending=False)
        df["data"] = df["data"].dt.date
    
    valor_risco_usd = get_valor_risco_usd()
    
    # Distribuir em 3 colunas
    cols = st.columns(3)
    
    for i, (_, row) in enumerate(df.iterrows()):
        col = cols[i % 3]
        
        ativo = str(row.get("ativo", "Desconhecido")).replace("_USDC_PERP", "")
        data_t = pd.to_datetime(row.get("data")).strftime("%d/%m/%Y") if pd.notna(row.get("data")) else "N/A"
        dir_t = row.get("tipo", "N/A")
        rr = row.get("resultado_r", 0.0)
        
        if "resultado_usd_calc" in row and pd.notna(row["resultado_usd_calc"]):
            usd = row["resultado_usd_calc"]
        elif "resultado_financeiro" in row and pd.notna(row["resultado_financeiro"]):
            usd = row["resultado_financeiro"]
        else:
            usd = rr * valor_risco_usd
            
        icon = "🟢" if rr > 0 else ("🔴" if rr < 0 else "⚪")
        color = "#10b981" if rr > 0 else ("#ef4444" if rr < 0 else "#9ca3af")
        
        with col:
            with st.container(border=True):
                # Header Section
                st.markdown(
                    f"""
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                        <strong style="font-size: 1.1rem; color: #e5e7eb;">{ativo}</strong>
                        <span style="font-size: 0.8rem; color: #9ca3af;">{data_t}</span>
                    </div>
                    <div style="font-size: 1.4rem; font-weight: 800; color: {color}; margin-bottom: 12px; text-shadow: 0 0 8px {color}40;">
                        {icon} {rr:.2f} R
                    </div>
                    """, 
                    unsafe_allow_html=True
                )
                
                # Link da Imagem
                img = str(row.get("imagem_url", ""))
                if img and img.lower() != 'nan' and img.strip():
                    st.markdown(f"[🔗 Ver Print do Trade]({img.strip()})")
                
                # Detalhes Ocultos no Expander formatados com "Tags"
                with st.expander("Ver Análise"):
                    setup = str(row.get("setup", ""))
                    motivo = str(row.get("motivo_stop", ""))
                    erro = str(row.get("erro_comum", ""))
                    
                    tags_html = ""
                    if setup and setup.lower() != 'nan':
                        tags_html += f'<span style="background: #1e3a8a; color: #bfdbfe; font-size: 0.75rem; padding: 2px 8px; border-radius: 999px; margin-right: 6px; display: inline-block; margin-bottom: 4px;">Setup: {setup}</span>'
                    if motivo and motivo.lower() != 'nan':
                        tags_html += f'<span style="background: #7f1d1d; color: #fca5a5; font-size: 0.75rem; padding: 2px 8px; border-radius: 999px; margin-right: 6px; display: inline-block; margin-bottom: 4px;">Stop: {motivo}</span>'
                    if erro and erro.lower() != 'nan':
                        tags_html += f'<span style="background: #78350f; color: #fcd34d; font-size: 0.75rem; padding: 2px 8px; border-radius: 999px; margin-right: 6px; display: inline-block; margin-bottom: 4px;">Erro: {erro}</span>'
                        
                    if tags_html:
                        st.markdown(f"<div style='margin-bottom: 12px;'>{tags_html}</div>", unsafe_allow_html=True)
                        
                    st.write(f"**Direção:** {dir_t}")
                    
                    licao = str(row.get("licao_do_dia", ""))
                    if licao and licao.lower() != 'nan' and licao.strip():
                        st.info(f"💡 {licao}")
                        
                    acao = str(row.get("Ação", row.get("acao", "")))
                    if acao and acao.lower() != 'nan' and acao.lower() != 'none':
                        st.error(f"⚠️ Ação Pendente: {acao}")

def show_dashboard() -> None:
    """Visão Geral: cards, curva de capital, calendário, setups."""
    st.title(":material/query_stats: Visão Geral")
    
    active_account = get_active_account()
    if not active_account:
        st.info("Nenhuma conta selecionada.")
        return

    df_raw = load_trades_df(active_account.id)

    if df_raw.empty:
        st.info(
            "Você ainda não lançou nenhum trade. "
            "Configure as **Configurações Operacionais** e use **Lançar Trade**."
        )
        return

    df_raw["data"] = pd.to_datetime(df_raw["data"]).dt.date
    min_date = df_raw["data"].min()
    max_date = df_raw["data"].max()

    st.markdown("### :material/filter_list: Filtros da Visão Geral")
    col_v1, col_v2 = st.columns(2)
    with col_v1:
        use_r_str = st.radio(
            "Visualização de Valores",
            ["Acumulado em R", "Acumulado em USD"],
            horizontal=True,
        )
        use_r = "R" in use_r_str
        
    with col_v2:
        view_mode = st.radio(
            "Modo de Visão",
            ["Acompanhamento Mensal", "Padrão", "Período Personalizado"],
            horizontal=True
        )
        is_monthly = (view_mode == "Acompanhamento Mensal")
        is_custom = (view_mode == "Período Personalizado")

    saldo_inicial_mes = 0.0
    start_date_mes = None
    period_label = ""
    selected_mes_nome = "" # Inicializa para evitar NameError
    valor_risco = get_valor_risco_usd()

    if is_custom:
        # Início da semana atual (Segunda-feira)
        hoje = date.today()
        inicio_semana = hoje - timedelta(days=hoje.weekday())
        
        date_range = st.date_input(
            "Selecione o Intervalo Customizado", 
            value=(inicio_semana, hoje),
            max_value=hoje,
            help="Selecione a data inicial e a data final."
        )
        
        # Validação de intervalo incompleto
        if isinstance(date_range, (list, tuple)) and len(date_range) < 2:
            st.warning("Selecione a data final do intervalo no calendário.")
            return # Interrompe a renderização até ter o intervalo completo
            
        period_label = f"{date_range[0].strftime('%d/%m/%Y')} a {date_range[1].strftime('%d/%m/%Y')}"

    elif not is_monthly:
        date_range = st.date_input("Filtrar Período", value=(min_date, max_date))
        if isinstance(date_range, (list, tuple)) and len(date_range) == 2:
            period_label = f"{date_range[0].strftime('%d/%m/%Y')} a {date_range[1].strftime('%d/%m/%Y')}"
        else:
            period_label = "Todo o Período"
    else:
        df_raw['year_month'] = pd.to_datetime(df_raw['data']).dt.to_period('M')
        meses_periodos = sorted(df_raw['year_month'].unique())
        
        if len(meses_periodos) == 0:
            st.warning("Não há meses suficientes.")
            date_range = (min_date, max_date)
            period_label = "Todo o Período"
        else:
            meses_nomes = [f"{p.month:02d}/{p.year}" for p in meses_periodos]
            
            # Identificar mês atual
            current_period = pd.Timestamp.today().to_period('M')
            current_mes_nome = f"{current_period.month:02d}/{current_period.year}"
            
            if current_mes_nome in meses_nomes:
                default_idx = meses_nomes.index(current_mes_nome)
            else:
                default_idx = len(meses_nomes) - 1
            
            selected_mes_nome = st.selectbox("Mês de Referência", options=meses_nomes, index=default_idx)
            period_label = f"Mês {selected_mes_nome}"
            selected_idx = meses_nomes.index(selected_mes_nome)
            
            selected_period = meses_periodos[selected_idx]
            start_date_mes = selected_period.to_timestamp().date()
            end_date_mes = (selected_period + 1).to_timestamp().date() - pd.Timedelta(days=1)
            
            cfg = get_config()
            banca_global = cfg.tamanho_banca_usd
            # Pre-calculate what was the equity *before* this month
            df_antes = df_raw[df_raw["data"] < start_date_mes]
            resultado_usd_antes = df_antes["resultado_r"].sum() * valor_risco
            saldo_inicial_mes = banca_global + resultado_usd_antes

            date_range = (start_date_mes, end_date_mes)
    
    if not is_monthly:
        # If standard or custom view, we want the running total to always start from the global bank
        cfg = get_config()
        saldo_inicial_mes = cfg.tamanho_banca_usd

    # Atualiza o Título do Dashboard com o período
    st.markdown(f"### Performance: {period_label}")

    df = df_raw.copy()
    if isinstance(date_range, tuple) and len(date_range) == 2:
        start, end = date_range
        df = df[(df["data"] >= start) & (df["data"] <= end)]

    if df.empty:
        st.warning("Nenhum trade encontrado para o respectivo período.")
        return

    st.markdown("---")
    st.subheader("Informações")

    render_summary_cards(df, use_r=use_r, valor_risco_usd=valor_risco)
    st.markdown('<br>', unsafe_allow_html=True)
    
    if is_monthly and saldo_inicial_mes > 0:
        lucro_usd = df["resultado_r"].sum() * valor_risco
        crescimento_pct = (lucro_usd / saldo_inicial_mes) * 100.0
        
        st.markdown(
            f"""
            <div style="margin-top: -1rem; margin-bottom: 2rem;">
                <div class="metric-card" style="border-color: #3b82f6;">
                    <div class="metric-label">% de Crescimento sobre a Banca Inicial ({selected_mes_nome})</div>
                    <div class="metric-value" style="color: #60a5fa;">{crescimento_pct:+.2f}%</div>
                    <div class="metric-subvalue">Lucro: {format_currency(lucro_usd)} / Saldo Inicial: {format_currency(saldo_inicial_mes)}</div>
                </div>
            </div>
            """, unsafe_allow_html=True
        )

    # RR Metrics
    render_rr_metrics(df, use_r=use_r, valor_risco_usd=valor_risco)

    # Removed penalidades panel since it's fully implemented dynamically below equity
    col_left, col_right = st.columns([2, 1])
    with col_left:
        render_equity_charts(df, valor_risco_usd=valor_risco, initial_balance=saldo_inicial_mes, start_date=start_date_mes)

    with col_right:
        max_dd = calculate_max_drawdown(
            df, use_r=use_r, valor_risco_usd=valor_risco
        )
        if max_dd is not None:
            label = "Máx. Drawdown (R)" if use_r else "Máx. Drawdown (%)"
            st.markdown(
                f"""
                <div class="metric-card">
                    <div class="metric-label">{label}</div>
                    <div class="metric-value">{max_dd:.1f}{'R' if use_r else '%'}</div>
                </div>
                """,
                unsafe_allow_html=True,
            )
        render_setup_performance(df, use_r=use_r, valor_risco_usd=valor_risco)

    render_performance_calendar(df, use_r=use_r, valor_risco_usd=valor_risco, is_monthly_mode=is_monthly, initial_balance=saldo_inicial_mes)

    st.markdown("---")
    st.header("Erros, Ações e Stops")
    render_error_analysis(df, df_raw)
    st.markdown("---")
    render_process_analysis(df)
    
    st.markdown("---")
    st.header("Performance por Dias e Ativos")
    
    render_time_analysis(df, use_r=use_r, valor_risco_usd=valor_risco)
    render_session_analysis(df, use_r=use_r, valor_risco_usd=valor_risco)
    st.markdown("<br>", unsafe_allow_html=True)
    render_profitable_assets(df, use_r=use_r, valor_risco_usd=valor_risco)
        
    st.markdown("---")
    render_trade_gallery(df)

    st.markdown("---")
    
    col_pdf, col_ia = st.columns([1, 1])
    
    with col_pdf:
        pdf_bytes = generate_overview_pdf(df, df_raw, use_r, valor_risco, is_monthly, saldo_inicial_mes, period_label)
        st.download_button(
            label=":material/download: Baixar Relatório de Performance (PDF)",
            data=pdf_bytes,
            file_name=f"Relatorio_Overview_{datetime.now().strftime('%Y%m%d')}.pdf",
            mime="application/pdf",
            use_container_width=True
        )
        
    with col_ia:
        if st.button(":material/psychology: Gerar Insights do Período (IA)", use_container_width=True):
            with st.spinner("Analisando dados do período..."):
                # Preparação do Payload Otimizado (Estrangulamento via Pandas)
                winners = df[df["resultado_r"] > 0]
                losers = df[df["resultado_r"] < 0]
                
                wr = calculate_win_rate(df, use_r, valor_risco)
                pf = calculate_profit_factor(df, use_r, valor_risco)
                exp = calculate_expectancy(df, use_r, valor_risco)
                
                avg_mfe_w = calculate_avg_mfe_winners(df)
                avg_mae_w = calculate_avg_mae_winners(df)
                avg_mfe_l = calculate_avg_mfe_losers(df)
                avg_r_w = calculate_avg_r_winners(df)
                avg_r_l = losers["resultado_r"].mean() if not losers.empty else 0
                
                def get_top_tags(sub_df, col_name, top_n=3):
                    if col_name not in sub_df.columns: 
                        return "Nenhum"
                    # Filtrar nulos e brancos antes de contar
                    valid_data = sub_df[sub_df[col_name].notna()]
                    valid_data = valid_data[valid_data[col_name].astype(str).str.strip().isin(['nan', '', 'None']) == False]
                    
                    if valid_data.empty: 
                        return "Nenhum"
                    
                    top = valid_data[col_name].value_counts().head(top_n).to_dict()
                    return ", ".join([f"{k} ({v}x)" for k, v in top.items()])

                payload_ia = f"""
                PERÍODO: {period_label}
                TOTAL TRADES: {len(df)}
                WIN RATE: {wr:.1f}% | PROFIT FACTOR: {pf:.2f} | EXPECTÂNCIA: {exp:.2f}R

                MÉTRICAS DE PREÇO (MÉDIAS):
                - Vencedores: MFE {avg_mfe_w:.1f}R | MAE {avg_mae_w:.1f}R | RR Final {avg_r_w:.2f}R
                - Perdedores: MFE {avg_mfe_l:.1f}R | RR Final {avg_r_l:.2f}R

                ANÁLISE QUALITATIVA (TOP FREQUÊNCIA):
                - Erros (Vencedores): {get_top_tags(winners, 'erro_comum')}
                - Erros (Perdedores): {get_top_tags(losers, 'erro_comum')}
                - Sentimentos: {get_top_tags(df, 'sentimento')}
                - Motivos de Stop: {get_top_tags(df, 'motivo_stop')}
                """
                
                user_id = st.session_state.get("user_id")
                res = get_period_insights(payload_ia, user_id)
                
                if res["success"]:
                    st.session_state["period_insights"] = res["message"]
                else:
                    st.error(res["message"])

    # Exibição dos Insights
    if "period_insights" in st.session_state:
        st.markdown("")
        with st.expander("🧠 Insights da IA para o Período", expanded=True):
            st.write(st.session_state["period_insights"])
            if st.button("Limpar Insights"):
                del st.session_state["period_insights"]
                st.rerun()