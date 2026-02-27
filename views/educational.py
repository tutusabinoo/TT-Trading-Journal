import streamlit as st

def show_educational() -> None:
    # Obter a sub-aba ativa via session_state ou padrão
    aba_ativa = st.session_state.get("edu_tab", "Checklist")
    
    if "Checklist" in aba_ativa:
        st.title(":material/fact_check: Checklist para Entradas")
        st.info(':material/construction: EM DESENVOLVIMENTO: Esta seção servirá para guiar seu plano de trade e estudos.')
    else:
        st.title(":material/menu_book: Biblioteca de Estudos")
        st.info(':material/construction: EM DESENVOLVIMENTO: Esta seção servirá para guiar seu plano de trade e estudos.')
