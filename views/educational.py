import streamlit as st
import pytz
from datetime import datetime
from logic.macro_calendar import get_macro_events

def show_educational() -> None:
    # 1. Lógica de Persistência Simples
    if 'df_buffer' not in st.session_state:
        st.session_state['df_buffer'] = get_macro_events()

    aba_ativa = st.session_state.get("edu_tab", "Checklist")

    if "Checklist" in aba_ativa:
        st.title(":material/fact_check: Checklist para Entradas")
        st.info(':material/construction: EM DESENVOLVIMENTO: Esta seção servirá para guiar seu plano de trade e estudos.')
        
    elif "Calendário" in aba_ativa:
        st.title(":material/calendar_month: Calendário Macro")
        
        # Cabeçalho
        col1, col2 = st.columns([3, 1], vertical_alignment="center") 
        with col1:
            tz_brt = pytz.timezone('America/Sao_Paulo')
            st.write(f"**Data:** {datetime.now(tz_brt).strftime('%d/%m/%Y')}")
        with col2:
            if st.button("Atualizar Dados", use_container_width=True):
                get_macro_events.clear()
                st.rerun()

        st.markdown("---")

        # Atualização visível e natural do Streamlit
        with st.spinner("Carregando grade econômica semanal..."):
            df_events = get_macro_events()
            
        # Se veio dado novo, alimenta o buffer
        if df_events is not None and not df_events.empty:
            st.session_state['df_buffer'] = df_events

        # Garantia de Exibição: Pega o estado atual de sobrevivência/buffer
        df_para_exibir = st.session_state.get('df_buffer')
            
        if df_para_exibir is not None and not df_para_exibir.empty:
            df_display = df_para_exibir.copy()
            # Renomeação visual
            nomes_colunas = {
                'Data': 'Data/Hora (BRT)', 'Horário': 'Horário', 'Moeda': 'Moeda',
                'Impacto': 'Impacto', 'Evento': 'Evento', 'Previous': 'Anterior',
                'Estimate': 'Projeção', 'Actual': 'Atual'
            }
            df_display.rename(columns=nomes_colunas, inplace=True)
            
            st.dataframe(
                df_display, 
                use_container_width=True, 
                hide_index=True,
                column_config={
                    "Atual": st.column_config.TextColumn("Atual", default="-"),
                    "Projeção": st.column_config.TextColumn("Projeção", default="-"),
                    "Anterior": st.column_config.TextColumn("Anterior", default="-")
                }
            )
        else:
            st.warning("Nenhum evento econômico pôde ser carregado. Tente novamente mais tarde.")

    else: # Aba "Biblioteca de Estudos"
        st.title(":material/menu_book: Biblioteca de Estudos")
        st.info(':material/construction: EM DESENVOLVIMENTO: Esta seção servirá para guiar seu plano de trade e estudos.')