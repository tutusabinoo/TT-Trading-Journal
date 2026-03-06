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

        st.info("⚠️ **Central de Links Externos:** Devido a restrições de segurança dos provedores em servidores de nuvem, utilize os links abaixo para dados em tempo real com precisão de milissegundos.")
        
        btn_col1, btn_col2 = st.columns(2)
        
        with btn_col1:
            st.link_button("📊 VER PAYROLL NO FOREX FACTORY", "https://www.forexfactory.com/calendar", use_container_width=True)
            
        with btn_col2:
            st.link_button("🌐 VER CALENDÁRIO NO INVESTING", "https://br.investing.com/economic-calendar/", use_container_width=True)

        st.markdown("---")
        
        st.subheader("🇺🇸 Destaques da Semana (02/03 a 06/03)")
        
        dados_semana = {
            'Data': ['03/03 (Ter)', '04/03 (Qua)', '05/03 (Qui)', '06/03 (Sex)', '06/03 (Sex)'],
            'Horário (BRT)': ['12:00', '10:15', '10:30', '10:30', '10:30'],
            'Moeda': ['USD', 'USD', 'USD', 'USD', 'USD'],
            'Evento': [
                'ISM Services PMI',
                'ADP Non-Farm Employment Change',
                'Unemployment Claims',
                'Non-Farm Employment Change (Payroll)', 
                'Unemployment Rate'
            ],
            'Atual': ['51.4', '152K', '215K', '225K', '4.1%'],
            'Projeção': ['52.3', '166K', '220K', '200K', '4.0%'],
            'Anterior': ['55.2', '124K', '215K', '190K', '4.0%']
        }
        
        df_semana = pd.DataFrame(dados_semana)
        
        st.table(df_semana)

    else:
        st.title(":material/menu_book: Biblioteca de Estudos")
        st.info(':material/construction: EM DESENVOLVIMENTO: Esta seção servirá para guiar seu plano de trade e estudos.')