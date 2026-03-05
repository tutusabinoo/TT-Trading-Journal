import streamlit as st
import pytz
from datetime import datetime
from logic.macro_calendar import get_macro_events

def show_educational() -> None:
    # Recupera a sub-aba ativa
    aba_ativa = st.session_state.get("edu_tab", "Checklist")
    
    if "Checklist" in aba_ativa:
        st.title(":material/fact_check: Checklist para Entradas")
        st.info(':material/construction: EM DESENVOLVIMENTO: Esta seção servirá para guiar seu plano de trade e estudos.')
        
    elif "Calendário" in aba_ativa:
        st.title(":material/calendar_month: Calendário Macro")
        
        tz_brt = pytz.timezone('America/Sao_Paulo')
        agora_brt = datetime.now(tz_brt)
        
        # Criando colunas com alinhamento vertical centralizado
        col1, col2 = st.columns([3, 1], vertical_alignment="center") 
        
        with col1:
            # Removida a margem extra do markdown para garantir o alinhamento
            st.markdown(f"<h3 style='margin:0; font-size:1rem;'>Data de Hoje: {agora_brt.strftime('%d/%m/%Y')}</h3>", unsafe_allow_html=True)
            
        with col2:
            if st.button("Atualizar Dados", use_container_width=True):
                st.rerun()
            
        st.markdown("---")
        
        with st.spinner("Carregando grade econômica semanal..."):
            df_events = get_macro_events()
            
            if df_events.empty:
                st.info("Sem eventos relevantes para esta semana.")
            else:
                st.dataframe(
                    df_events,
                    use_container_width=True,
                    hide_index=True,
                    column_config={
                        "Data": st.column_config.TextColumn("Data", width="small"),
                        "Horário": st.column_config.TextColumn("Horário", width="small"),
                        "Evento": st.column_config.TextColumn("Evento", width="large"),
                        "Impacto": st.column_config.TextColumn("Impacto")
                    }
                )
    
    else: # Aba "Biblioteca de Estudos"
        st.title(":material/menu_book: Biblioteca de Estudos")
        st.info(':material/construction: EM DESENVOLVIMENTO: Esta seção servirá para guiar seu plano de trade e estudos.')