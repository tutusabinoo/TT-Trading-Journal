import streamlit as st
import pytz
from datetime import datetime
import pandas as pd

def show_educational() -> None:
    aba_ativa = st.session_state.get("edu_tab", "Checklist")

    if "Checklist" in aba_ativa:
        st.title(":material/fact_check: Checklist para Entradas")
        st.info(':material/construction: EM DESENVOLVIMENTO: Esta seção servirá para guiar seu plano de trade e estudos.')
        
    elif "Calendário" in aba_ativa:
        st.title(":material/calendar_month: Painel Macro Econômico")
        
        # Cabeçalho
        col1, col2 = st.columns([3, 1], vertical_alignment="center") 
        with col1:
            tz_brt = pytz.timezone('America/Sao_Paulo')
            st.write(f"**Data:** {datetime.now(tz_brt).strftime('%d/%m/%Y')}")

        st.markdown("---")

        st.info("⚠️ **Painel de Operações Externas:** Devido a políticas rígidas de CORS e bloqueios de IP (*Cloudflare*) implementadas pelos provedores de dados macroeconômicos (ForexFactory, DailyFX, Investing), a extração nativa via servidor foi desativada em prol de resiliência e estabilidade absoluta. Utilize as centrais de comando oficiais abaixo.")
        
        # Dashboard de Links Externos Rápidos
        st.subheader("🔗 Links de Acesso Rápido")
        
        btn_col1, btn_col2, btn_col3 = st.columns(3)
        
        with btn_col1:
            st.link_button("📊 VER PAYROLL NO FOREX FACTORY", "https://www.forexfactory.com/calendar", use_container_width=True)
            
        with btn_col2:
            st.link_button("🌐 VER CALENDÁRIO NO INVESTING", "https://br.investing.com/economic-calendar/", use_container_width=True)
            
        with btn_col3:
            st.link_button("📉 DAILYFX REAL-TIME", "https://www.dailyfx.com/economic-calendar", use_container_width=True)

        st.markdown("---")
        
        # Tabela de Backup / Fechamento (Sexta, 06 de Março de 2026 - Payroll)
        st.subheader("🇺🇸 Destaques do Dia (06/03/2026)")
        
        dados_hoje = {
            'Horário (BRT)': ['10:30', '10:30', '10:30'],
            'Moeda': ['USD', 'USD', 'USD'],
            'Impacto': ['ALTO', 'ALTO', 'ALTO'],
            'Evento': [
                'Non-Farm Employment Change (Payroll)', 
                'Unemployment Rate', 
                'Average Hourly Earnings m/m'
            ],
            'Atual': ['225K', '4.1%', '0.2%'],
            'Projeção': ['200K', '4.0%', '0.3%'],
            'Anterior': ['190K', '4.0%', '0.3%']
        }
        
        df_hoje = pd.DataFrame(dados_hoje)
        
        st.dataframe(
            df_hoje, 
            use_container_width=True, 
            hide_index=True,
            column_config={
                "Impacto": st.column_config.TextColumn("Impacto") # Deixando simples
            }
        )

    else:
        st.title(":material/menu_book: Biblioteca de Estudos")
        st.info(':material/construction: EM DESENVOLVIMENTO: Esta seção servirá para guiar seu plano de trade e estudos.')