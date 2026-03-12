import streamlit as st
from datetime import datetime
from database.firebase_manager import buscar_hold_config_firebase, salvar_hold_transaction_firebase

def render_hodler_launch():
    st.title(":material/add_circle: Lançar Holds")
    st.markdown("Registre suas compras e vendas para compor seu portfólio de longo prazo.")
    
    user_id = st.session_state.get('user_id')
    if not user_id:
        st.error("Usuário não autenticado.")
        return
        
    config = buscar_hold_config_firebase(user_id)
    ativos_configurados = list(config.get("ativos", {}).keys())
    
    if not ativos_configurados:
        st.warning("Você ainda não definiu nenhum ativo na sua Carteira Ideal. Vá em Configurações Hodler primeiro.")
        return
        
    with st.container(border=True):
        st.subheader("Novo Lançamento")
        with st.form("form_lancamento_hold"):
            col1, col2 = st.columns(2)
            
            with col1:
                ativo = st.selectbox("Ativo", options=ativos_configurados)
                data_lancamento = st.date_input("Data do Lançamento", value=datetime.today())
                tipo = st.radio("Tipo de Transação", options=["Compra", "Venda"], horizontal=True)
            
            with col2:
                origem = st.selectbox("Capital", options=["Aporte Externo", "Realocação de ativos"])
                quantidade = st.number_input("Quantidade (Ex: 0.05 BTC)", min_value=0.0001, step=0.01, format="%.4f")
                preco_medio = st.number_input("Preço Médio Pago/Vendido (US$)", min_value=0.01, step=1.0)
            
            detalhes = st.text_input("Detalhes / Anotação (Ex: DCA Mensal, Realização de lucros...)")
            
            submit = st.form_submit_button("Registrar Transação", type="primary", use_container_width=True)
            
            if submit:
                # Opcional: Se for venda, a quantidade pode ser salva como negativa para facilitar soma depois
                quantidade_sinal = quantidade if tipo == "Compra" else -quantidade
                
                transacao = {
                    "ativo": ativo,
                    "data": data_lancamento.strftime("%Y-%m-%d"),
                    "tipo": tipo,
                    "origem": origem,
                    "quantidade": quantidade_sinal,
                    "preco": preco_medio,
                    "detalhes": detalhes
                }
                
                salvar_hold_transaction_firebase(user_id, transacao)
                st.success("Transação registrada com sucesso!")
