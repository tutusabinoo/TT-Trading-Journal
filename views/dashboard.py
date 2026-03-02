import streamlit as st
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
from datetime import date, datetime
from fpdf import FPDF

from database.models import Trade
from modules.database_manager import get_active_account, get_config, get_valor_risco_usd, save_account_config, create_account, get_all_accounts, load_trades_df, update_trade, delete_trade, _import_csv_to_db, get_db_session
from sqlalchemy import select
from modules.logic_utils import _parse_csv_trades, _fetch_backpack_fills
from logic.calculator import compute_valor_risco_usd, get_accumulated_series, calculate_win_rate, calculate_expectancy, calculate_profit_factor, get_daily_pnl, calculate_max_drawdown

MOTIVOS_STOP = ["", "Stop de jogo", "Erro técnico/de leitura", "Erro de disciplina"]
ERROS_COMUNS = ["", "Sufocar o Trade (BE cedo demais)", "Alvo Encurtado (Sair antes do 3:1)", "Ignorar o BTC (Contexto Macro contra)", "FOMO (Forçar setup só pelo RR alto)", "Entrar antes do Sweep (Ignorar liquidez, PDH/L)", "Operar no Ruído (Feriado/Fim de Semana)", "Overtrading (Não respeitar limite de stops)", "Revenge Trading (Vingança)", "Micro-Gerenciamento (CHoCH forçado em LTF)"]
def format_currency(value: float) -> str:
    """Formata valor em USD."""
    return f"${value:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")

def generate_overview_pdf(df: pd.DataFrame, df_raw: pd.DataFrame, use_r: bool, valor_risco: float, is_monthly: bool, saldo_inicial: float, nome_mes: str) -> bytes:
    """Gera PDF de Visão Geral com métricas de performance numéricas e tabelas."""
    pdf = FPDF(orientation="P", unit="mm", format="A4")
    pdf.add_page()
    pdf.set_font("helvetica", "B", 16)
    
    # Cabeçalho
    pdf.cell(0, 10, f"Relatorio de Performance - {nome_mes}", 0, 1, "C")
    pdf.set_font("helvetica", "", 10)
    pdf.cell(0, 10, f"Gerado em: {datetime.now().strftime('%d/%m/%Y %H:%M')}", 0, 1, "R")
    pdf.ln(5)

    if df.empty:
        pdf.cell(0, 10, "Nenhum trade registrado no periodo.", 0, 1, "C")
        return bytes(pdf.output())

    # Calculo Metricas Gerais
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
    
    # Quadro de métricas (6 linhas agora)
    pdf.cell(60, 8, "Total de Trades:", 0, 0)
    pdf.cell(50, 8, str(total_trades), 0, 1)
    pdf.cell(60, 8, "Lucro/Prejuizo:", 0, 0)
    pdf.cell(50, 8, val_tot, 0, 1)
    pdf.cell(60, 8, "Win Rate:", 0, 0)
    pdf.cell(50, 8, val_wr, 0, 1)
    pdf.cell(60, 8, "Expectativa:", 0, 0)
    pdf.cell(50, 8, val_exp, 0, 1)
    pdf.cell(60, 8, "Profit Factor:", 0, 0)
    pdf.cell(50, 8, val_pf, 0, 1)
    pdf.cell(60, 8, "Crescimento da Banca:", 0, 0)
    pdf.cell(50, 8, crescimento_str, 0, 1)
    pdf.ln(5)

    # Analise de Erros
    pdf.set_font("helvetica", "B", 12)
    pdf.cell(0, 10, "Analise de Erros (Mistakes) - Frequencia", 0, 1, "L")
    
    # Erros comuns
    df_err = df[df["erro_comum"].notna()]
    df_err = df_err[df_err["erro_comum"].astype(str).str.strip() != ""]
    
    pdf.set_font("helvetica", "B", 10)
    pdf.cell(80, 8, "Erro Comum", 1, 0, "C")
    pdf.cell(30, 8, "Ocorrencias", 1, 1, "C")
    
    pdf.set_font("helvetica", "", 10)
    if not df_err.empty:
        err_counts = df_err["erro_comum"].value_counts().reset_index()
        for _, row in err_counts.iterrows():
            pdf.cell(80, 8, str(row["erro_comum"])[:35], 1, 0, "C")
            pdf.cell(30, 8, str(row["count"]), 1, 1, "C")
    else:
        pdf.cell(110, 8, "Nenhum erro registrado.", 1, 1, "C")
    pdf.ln(5)
    
    # Motivos de Stop
    df_stop = df[df["motivo_stop"].notna()]
    df_stop = df_stop[df_stop["motivo_stop"].astype(str).str.strip() != ""]
    
    pdf.set_font("helvetica", "B", 10)
    pdf.cell(80, 8, "Motivo de Stop", 1, 0, "C")
    pdf.cell(30, 8, "Ocorrencias", 1, 1, "C")
    
    pdf.set_font("helvetica", "", 10)
    if not df_stop.empty:
        stop_counts = df_stop["motivo_stop"].value_counts().reset_index()
        for _, row in stop_counts.iterrows():
            pdf.cell(80, 8, str(row["motivo_stop"])[:35], 1, 0, "C")
            pdf.cell(30, 8, str(row["count"]), 1, 1, "C")
    else:
        pdf.cell(110, 8, "Nenhum motivo registrado.", 1, 1, "C")
    pdf.ln(10)

    # Acoes Pendentes Globais
    pdf.set_font("helvetica", "B", 12)
    pdf.cell(0, 10, "Acoes Pendentes (Globais)", 0, 1, "L")
    
    df_panel = df_raw.copy()
    if 'acao_concluida' not in df_panel.columns:
        df_panel['acao_concluida'] = 0
    else:
        df_panel['acao_concluida'] = df_panel['acao_concluida'].fillna(0).astype(int)
    if 'acao' not in df_panel.columns:
        df_panel['acao'] = None
    df_panel["Ação"] = df_panel["acao"].fillna("")
    
    df_pendente = df_panel[
        (df_panel["Ação"] != "") &
        (df_panel["Ação"] != "OK") &
        (df_panel["acao_concluida"] == 0)
    ].sort_values("data", ascending=False)
    
    pdf.set_font("helvetica", "", 10)
    if df_pendente.empty:
        pdf.cell(0, 8, "Todas as pendencias estao resolvidas!", 0, 1, "L")
    else:
        for _, row in df_pendente.iterrows():
            ativo = str(row.get("ativo", ""))[:15]
            data_raw = row.get("data")
            d_val = pd.to_datetime(data_raw).strftime("%d/%m/%Y") if pd.notna(data_raw) else "Data N/A"
            acao_txt = str(row.get("Ação", ""))[:80]
            # MultiCell breaks lines automatically
            pdf.multi_cell(0, 6, f"[{d_val}] {ativo}: {acao_txt}", border=1)
            
    pdf.ln(10)

    # Tabela de Ativos
    pdf.set_font("helvetica", "B", 12)
    pdf.cell(0, 10, "Performance por Ativo", 0, 1, "L")

    # Tabela de Dias da Semana
    pdf.set_font("helvetica", "B", 12)
    pdf.cell(0, 10, "Performance por Dia da Semana", 0, 1, "L")
    
    df_dias = df.copy()
    df_dias["data_dt"] = pd.to_datetime(df_dias["data"])
    df_dias["dia_sem"] = df_dias["data_dt"].dt.day_name().map({
        "Monday": "Segunda", "Tuesday": "Terca", "Wednesday": "Quarta",
        "Thursday": "Quinta", "Friday": "Sexta", "Saturday": "Sabado", "Sunday": "Domingo"
    })
    
    df_agrup_dias = df_dias.groupby("dia_sem")["resultado_r"].sum().reset_index()
    if not use_r:
        df_agrup_dias["resultado_usd"] = df_agrup_dias["resultado_r"] * valor_risco
        
    pdf.set_font("helvetica", "B", 10)
    pdf.cell(80, 8, "Dia da Semana", 1, 0, "C")
    pdf.cell(50, 8, "PnL (R)" if use_r else "PnL (USD)", 1, 1, "C")
    
    pdf.set_font("helvetica", "", 10)
    ordem_dias = {"Segunda":1, "Terca":2, "Quarta":3, "Quinta":4, "Sexta":5, "Sabado":6, "Domingo":7}
    df_agrup_dias["ordenacao"] = df_agrup_dias["dia_sem"].map(ordem_dias)
    
    for _, row in df_agrup_dias.sort_values(by="ordenacao").iterrows():
        dia = str(row["dia_sem"])
        pnl_val = row["resultado_r"] if use_r else row["resultado_usd"]
        pnl_str = f"{pnl_val:.2f} R" if use_r else format_currency(pnl_val)
        
        pdf.cell(80, 8, dia, 1, 0, "C")
        pdf.cell(50, 8, pnl_str, 1, 1, "C")
        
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
    if st.checkbox("👁️ Mostrar Saldo em $", value=False):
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
                <div class="metric-label">RR Médio</div>
                <div class="metric-value">{rr_medio:.2f}R</div>
                <div class="metric-subvalue">Soma R / Total Trades</div>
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
    
    c1, c2 = st.columns(2)
    
    with c1:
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
                showlegend=False,
                paper_bgcolor='rgba(0,0,0,0)',
                plot_bgcolor='rgba(0,0,0,0)'
            )
            st.plotly_chart(fig_err, use_container_width=True)
        else:
            st.info("Nenhum erro comum registrado.")
                
    with c2:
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

def render_time_analysis(df: pd.DataFrame, use_r: bool = True, valor_risco_usd: float | None = None) -> None:
    """Performance por Dia da Semana e Hora do Dia."""
    if valor_risco_usd is None:
        valor_risco_usd = get_valor_risco_usd()
        
    if df.empty:
        return
        
    st.subheader("Performance por Horário e Dia")
    
    df_time = df.copy()
    df_time["data"] = pd.to_datetime(df_time["data"])
    df_time["dia_semana"] = df_time["data"].dt.day_name()
    
    dias_map = {
        "Monday": "Segunda", "Tuesday": "Terça", "Wednesday": "Quarta",
        "Thursday": "Quinta", "Friday": "Sexta", "Saturday": "Sábado", "Sunday": "Domingo"
    }
    df_time["dia_semana"] = df_time["dia_semana"].map(dias_map)
    ordem_dias = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"]
    
    def extract_hour(iso_str):
        if pd.isna(iso_str) or not str(iso_str).strip():
            return None
        try:
            return pd.to_datetime(iso_str).hour
        except:
            return None
            
    if "opened_at_iso" in df_time.columns:
        df_time["hora"] = df_time["opened_at_iso"].apply(extract_hour)
    else:
        df_time["hora"] = None
    
    col_pnl = "resultado_r" if use_r else "resultado_financeiro"
    if not use_r and col_pnl not in df_time.columns:
        df_time[col_pnl] = df_time["resultado_r"] * valor_risco_usd

    y_label = "PnL (R)" if use_r else "PnL (USD)"

    c1, c2 = st.columns(2)
    with c1:
        grouped_dia = df_time.groupby("dia_semana")[col_pnl].sum().reindex(ordem_dias).fillna(0).reset_index()
        fig_dia = px.bar(
            grouped_dia, x="dia_semana", y=col_pnl, 
            labels={"dia_semana": "Dia da Semana", col_pnl: y_label},
            title="PnL por Dia da Semana", text_auto=".1f"
        )
        fig_dia.update_layout(template="plotly_dark", margin=dict(l=10, r=10, t=30, b=10))
        st.plotly_chart(fig_dia, use_container_width=True)

    with c2:
        valid_hours = df_time.dropna(subset=["hora"])
        if not valid_hours.empty:
            # Definição dos turnos
            bins = [-1, 5, 11, 17, 24]
            labels = ["Madrugada", "Manhã", "Tarde", "Noite"]
            valid_hours = valid_hours.copy()
            valid_hours["turno"] = pd.cut(valid_hours["hora"], bins=bins, labels=labels, right=True)
            
            # Corrige hora 0 que cairia no bin errado do right=True ou -1
            def assign_turno(h):
                if 0 <= h <= 5: return "Madrugada"
                elif 6 <= h <= 11: return "Manhã"
                elif 12 <= h <= 17: return "Tarde"
                else: return "Noite"
            valid_hours["turno"] = valid_hours["hora"].apply(assign_turno)
                
            grouped_turno = valid_hours.groupby("turno")[col_pnl].sum().reindex(labels).fillna(0).reset_index()
            
            fig_turno = go.Figure(
                data=[
                    go.Bar(
                        x=grouped_turno["turno"], 
                        y=grouped_turno[col_pnl],
                        marker_color="#60B4FF",
                        text=grouped_turno[col_pnl].apply(lambda x: f"{x:.1f}"),
                        textposition="outside",
                        hovertemplate="Turno: %{x} | PnL Total: %{y:.2f}" + ("R" if use_r else "$") + "<extra></extra>"
                    )
                ]
            )
            
            fig_turno.update_layout(
                title=dict(text="PnL por Horário do Dia", font=dict(color="#f7fafc", size=14)),
                template="plotly_dark", 
                margin=dict(l=0, r=0, t=40, b=0),
                plot_bgcolor="rgba(0,0,0,0)",
                paper_bgcolor="rgba(0,0,0,0)",
                showlegend=False,
                hoverlabel=dict(bgcolor="#1a1e23", font_size=13, font_family="Inter, sans-serif"),
                xaxis=dict(
                    showgrid=False, zeroline=False, showline=False, zerolinewidth=0,
                    tickfont=dict(color="#718096", family="Inter, sans-serif"), title=""
                ),
                yaxis=dict(
                    showgrid=False, zeroline=False, showline=False, zerolinewidth=0,
                    tickfont=dict(color="#718096", family="Inter, sans-serif"), title=""
                )
            )
            st.plotly_chart(fig_turno, use_container_width=True, config={'displayModeBar': False})
            
        else:
            st.info("Sem dados de horário de abertura para calcular PnL por turno.")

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
            ["Acumulado em R (recomendado)", "Acumulado em USD"],
            horizontal=True,
        )
        use_r = "R" in use_r_str
        
    with col_v2:
        view_mode = st.radio(
            "Modo de Visão",
            ["Acompanhamento Mensal", "Padrão"],
            horizontal=True
        )
        is_monthly = (view_mode == "Acompanhamento Mensal")

    saldo_inicial_mes = 0.0
    start_date_mes = None
    selected_mes_nome = ""
    valor_risco = get_valor_risco_usd()


    if not is_monthly:
        date_range = st.date_input("Filtrar Período", value=(min_date, max_date))
    else:
        df_raw['year_month'] = pd.to_datetime(df_raw['data']).dt.to_period('M')
        meses_periodos = sorted(df_raw['year_month'].unique())
        
        if len(meses_periodos) == 0:
            st.warning("Não há meses suficientes.")
            date_range = (min_date, max_date)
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

            selected_period = meses_periodos[selected_idx]
            date_range = (start_date_mes, end_date_mes)
    
    if not is_monthly:
        # If standard view, we want the running total to always start from the global bank
        cfg = get_config()
        saldo_inicial_mes = cfg.tamanho_banca_usd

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
    st.header("Performance por Horário, Dias e Ativos")
    
    render_time_analysis(df, use_r=use_r, valor_risco_usd=valor_risco)
    st.markdown("<br>", unsafe_allow_html=True)
    render_profitable_assets(df, use_r=use_r, valor_risco_usd=valor_risco)
        
    st.markdown("---")
    render_trade_gallery(df)

    st.markdown("---")
    pdf_bytes = generate_overview_pdf(df, df_raw, use_r, valor_risco, is_monthly, saldo_inicial_mes, selected_mes_nome)
    st.download_button(
        label="📥 Baixar Relatório de Performance (PDF)",
        data=pdf_bytes,
        file_name=f"Relatorio_Overview_{datetime.now().strftime('%Y%m%d')}.pdf",
        mime="application/pdf"
    )
