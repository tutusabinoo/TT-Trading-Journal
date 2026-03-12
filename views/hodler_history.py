import streamlit as st
import pandas as pd
from database.firebase_manager import buscar_holds_transactions_firebase, deletar_hold_transaction_firebase

def render_hodler_history():
    st.title(":material/history: Histórico de Holds")
    st.markdown("Acompanhe todas as suas transações de longo prazo. Você pode remover lançamentos incorretos.")
    
    user_id = st.session_state.get('user_id')
    if not user_id:
        st.error("Usuário não autenticado.")
        return
        
    transactions = buscar_holds_transactions_firebase(user_id)
    
    if not transactions:
        st.info("Nenhuma transação de hold registrada ainda.")
        return
        
    df = pd.DataFrame(transactions)
    
    # Reordenar colunas
    cols = ["data", "ativo", "tipo", "origem", "quantidade", "preco", "detalhes"]
    # Manter o ID para exclusão, mas pode esconder na tabela principal
    df_display = df[cols].copy()
    
    # Formatação basica
    df_display["preco"] = df_display["preco"].apply(lambda x: f"${x:,.2f}")
    df_display["quantidade"] = df_display["quantidade"].apply(lambda x: f"{x:.8f}".rstrip('0').rstrip('.'))
    
    st.dataframe(df_display, use_container_width=True, hide_index=True)
    
    st.divider()
    
    st.subheader("Excluir Lançamento")
    # Usa um dicionário ou lista para o Selectbox, exibindo Data + Ativo + Tipo para a pessoa reconhecer
    opcoes_exclusao = {
        t["id"]: f"{t.get('data', '')} | {t.get('ativo', '')} | {t.get('tipo', '')} | {t.get('quantidade', '')} | {t.get('detalhes', '')}"
        for t in transactions
    }
    
    transacao_selecionada = st.selectbox("Selecione o lançamento incorreto", options=list(opcoes_exclusao.keys()), format_func=lambda x: opcoes_exclusao[x])
    
    col1, col2 = st.columns([1, 4])
    with col1:
        if st.button("Remover e Recalcular", type="secondary", use_container_width=True):
            deletar_hold_transaction_firebase(transacao_selecionada)
            st.success("Transação removida com sucesso!")
            st.rerun()
