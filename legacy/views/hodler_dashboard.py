import streamlit as st
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
from datetime import datetime, timezone
from database.firebase_manager import (
    buscar_hold_config_firebase, 
    buscar_holds_transactions_firebase,
    salvar_portfolio_snapshot_firebase,
    buscar_portfolio_history_firebase
)
from logic.prices import get_crypto_price

def render_hodler_dashboard():
    st.title(":material/donut_large: Dashboard Portfolio")
    
    user_id = st.session_state.get('user_id')
    if not user_id:
        st.error("Usuário não autenticado.")
        return
        
    config = buscar_hold_config_firebase(user_id)
    ativos_ideal = config.get("ativos", {})
    
    transactions = buscar_holds_transactions_firebase(user_id)
    
    if not ativos_ideal:
        st.warning("Configure a sua Carteira Ideal primeiro (Aba Configurações).")
        return
        
    if not transactions:
        st.info("Você ainda não possui lançamentos. Vá para 'Lançar Holds' para registrar suas primeiras compras.")
        return
        
    # --- Processamento de Dados (Ativos e Preços em Tempo Real) ---
    df_trans = pd.DataFrame(transactions)
    df_trans['data'] = pd.to_datetime(df_trans['data'])
    df_trans = df_trans.sort_values('data')
    
    # 1. Total acumulado por ativo baseado nos lançamentos
    saldos = {}
    for _, row in df_trans.iterrows():
        ativo = row['ativo']
        qtd = float(row['quantidade'])
        saldos[ativo] = saldos.get(ativo, 0.0) + qtd
        
    # 2. Valor Nominal baseado no Preço Atual da KuCoin
    patrimonio_atual_usd = 0.0
    df_saldos = []
    
    # Exibe um spinner bonitinho na primeira vez que for buscar (ou quando o cache expirar)
    with st.spinner("Atualizando cotações (KuCoin)..."):
        for ativo, alvo_pct in ativos_ideal.items():
            qtd_atual = saldos.get(ativo, 0.0)
            preco_atual = get_crypto_price(ativo, "USDT")
            valor_usd = qtd_atual * preco_atual
            patrimonio_atual_usd += valor_usd
            
            df_saldos.append({
                "Ativo": ativo,
                "Quantidade": qtd_atual,
                "Preço Atual ($)": preco_atual,
                "Valor USD ($)": valor_usd,
                "Alvo Ideal (%)": alvo_pct,
            })
            
    # Calcular % Real Atual para rebalanceamento
    df_ativos = pd.DataFrame(df_saldos)
    df_ativos["% Real Atual"] = (df_ativos["Valor USD ($)"] / patrimonio_atual_usd * 100) if patrimonio_atual_usd > 0 else 0
    df_ativos["Gap (%)"] = df_ativos["% Real Atual"] - df_ativos["Alvo Ideal (%)"]
    
    def status_exposicao(gap):
        if gap < -2.0: return "Underexposed"
        if gap > 2.0: return "Overexposed"
        return "Ideal"
        
    df_ativos["Status"] = df_ativos["Gap (%)"].apply(status_exposicao)

    # --- Salvar Snapshot Fotográfico do Dia ---
    data_hoje_utc = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    
    snapshot_payload = {
        "patrimonio_usd": float(patrimonio_atual_usd),
        "btc_price": float(get_crypto_price("BTC", "USDT")),
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
    
    # Isso sobrescreverá o doc do dia com o valor mais recente (se bater várias vezes no mesmo dia)
    salvar_portfolio_snapshot_firebase(user_id, data_hoje_utc, snapshot_payload)

    # Gráficos e Metrics
    st.markdown(f"### Patrimônio Acumulado: **${patrimonio_atual_usd:,.2f}**")
    
    col1, col2 = st.columns([1, 1])
    
    # -------------------------------------------------------------
    # Gráfico 1: Alocação Atual por Ativo
    # -------------------------------------------------------------
    with col1:
        st.subheader("Alocação Atual vs Ideal")
        df_melted_bar = df_ativos.melt(id_vars=["Ativo"], value_vars=["Alvo Ideal (%)", "% Real Atual"], var_name="Tipo", value_name="Percentual")
        fig_bar = px.bar(
            df_melted_bar, 
            x="Ativo", 
            y="Percentual", 
            color="Tipo", 
            barmode="group",
            color_discrete_map={"Alvo Ideal (%)": "#39ff14", "% Real Atual": "#00bfff"},
            template="plotly_dark"
        )
        fig_bar.update_layout(paper_bgcolor="rgba(0,0,0,0)", plot_bgcolor="rgba(0,0,0,0)")
        st.plotly_chart(fig_bar, use_container_width=True)

    # -------------------------------------------------------------
    # Gráfico 2: Pizza de Patrimônio
    # -------------------------------------------------------------
    with col2:
        st.subheader("Fatia Patrimonial (USD $)")
        fig_pie = px.pie(
            df_ativos[df_ativos["Valor USD ($)"] > 0], 
            values="Valor USD ($)", 
            names="Ativo", 
            hole=0.4,
            template="plotly_dark",
            color_discrete_sequence=px.colors.qualitative.Pastel
        )
        fig_pie.update_layout(paper_bgcolor="rgba(0,0,0,0)", plot_bgcolor="rgba(0,0,0,0)")
        fig_pie.update_traces(textposition='inside', textinfo='percent+label')
        st.plotly_chart(fig_pie, use_container_width=True)
        
    # -------------------------------------------------------------
    # Gráfico 3 e 4: Evolução Patrimonial & Benchmark Histórico
    # -------------------------------------------------------------
    st.divider()
    
    col_g3, col_g4 = st.columns([4, 1])
    with col_g3:
        st.subheader("Evolução do Patrimônio Acumulado")
    with col_g4:
        comparar_btc = st.checkbox("Comparar com BTC", value=True)
        
    # --- Evolução baseada exclusivamente no Snapshot Diário (Marco Zero) ---
    history_data = buscar_portfolio_history_firebase(user_id)
    
    if len(history_data) > 1:
        df_history = pd.DataFrame(history_data)
        df_history['data'] = pd.to_datetime(df_history['data'])
        
        fig_line = go.Figure()
        fig_line.add_trace(go.Scatter(
            x=df_history['data'], 
            y=df_history['patrimonio_usd'], 
            mode='lines+markers',
            name='Seu Portfólio ($)',
            line=dict(color='#39ff14', width=3)
        ))
        
        if comparar_btc:
            base_portfolio = df_history['patrimonio_usd'].iloc[0]
            base_btc_price = df_history['btc_price'].iloc[0]
            
            if base_portfolio > 0 and base_btc_price > 0:
                btc_variations = df_history['btc_price'] / base_btc_price
                mock_btc_series = btc_variations * base_portfolio
                
                fig_line.add_trace(go.Scatter(
                    x=df_history['data'], 
                    y=mock_btc_series, 
                    mode='lines+markers',
                    name='Benchmark BTC',
                    line=dict(color='#f7931a', width=2, dash='dash')
                ))
            
        fig_line.update_layout(
            template="plotly_dark", 
            paper_bgcolor="rgba(0,0,0,0)", 
            plot_bgcolor="rgba(0,0,0,0)",
            legend=dict(orientation="h", yanchor="bottom", y=1.02, xanchor="right", x=1)
        )
        
        st.plotly_chart(fig_line, use_container_width=True)
    else:
        st.info("Iniciando rastreamento de performance. O histórico será construído a cada virada de dia (00:00 UTC).")

    # -------------------------------------------------------------
    # Tabela Final: Insights de Rebalanceamento
    # -------------------------------------------------------------
    st.divider()
    st.subheader("Visão de Rebalanceamento")
    # Destacar Over e Underexposed
    df_rebal = df_ativos.copy()
    
    def styler_status(val):
        color = 'transparent'
        if val == 'Overexposed':
            color = 'rgba(255, 64, 64, 0.3)' # Reddish
        elif val == 'Underexposed':
            color = 'rgba(57, 255, 20, 0.3)' # Greenish
        return f'background-color: {color}'

    # Exibe apenas algumas colunas para ficar limpo
    df_rebal_disp = df_rebal[["Ativo", "Quantidade", "Valor USD ($)", "Alvo Ideal (%)", "% Real Atual", "Status"]].copy()
    
    df_rebal_disp["Quantidade"] = df_rebal_disp["Quantidade"].apply(lambda x: f"{x:.4f}")
    df_rebal_disp["Valor USD ($)"] = df_rebal_disp["Valor USD ($)"].apply(lambda x: f"${x:,.2f}")
    df_rebal_disp["Alvo Ideal (%)"] = df_rebal_disp["Alvo Ideal (%)"].apply(lambda x: f"{x:.1f}%")
    df_rebal_disp["% Real Atual"] = df_rebal_disp["% Real Atual"].apply(lambda x: f"{x:.1f}%")
    
    st.dataframe(df_rebal_disp.style.map(styler_status, subset=['Status']), use_container_width=True, hide_index=True)
