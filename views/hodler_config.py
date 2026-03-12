import streamlit as st
import pandas as pd
from database.firebase_manager import buscar_hold_config_firebase, salvar_hold_config_firebase

def render_hodler_config():
    st.title(":material/tune: Configurações da Carteira")
    st.markdown("Defina a sua Carteira Ideal para o longo prazo. Adicione os ativos e a alocação desejada (%).")
    
    user_id = st.session_state.get('user_id')
    if not user_id:
        st.error("Usuário não autenticado.")
        return
        
    config = buscar_hold_config_firebase(user_id)
    ativos_alocacao = config.get("ativos", {})
    
    tab_carteira, tab_gestao = st.tabs(['Sua Carteira Ideal', 'Adicionar/Remover Ativo'])
    
    with tab_carteira:
        st.subheader("Sua Carteira Ideal")
        if not ativos_alocacao:
            st.info("Sua carteira ideal está vazia. Adicione ativos na outra aba para começar.")
        else:
            total_pct = sum(ativos_alocacao.values())
            
            # Show warning if percentage sum is != 100%
            if total_pct != 100:
                st.warning(f"Atenção: A soma das alocações é {total_pct:.1f}%. O ideal é fechar em 100%.")
            else:
                st.success(f"Alocação perfeitamente distribuída (100%).")
                
            df = pd.DataFrame([
                {"Ativo": k, "Alocação Desejada (%)": v} 
                for k, v in ativos_alocacao.items()
            ])
            # Ordenar por percentual
            df = df.sort_values(by="Alocação Desejada (%)", ascending=False).reset_index(drop=True)
            
            edited_df = st.data_editor(
                df, 
                use_container_width=True, 
                hide_index=True,
                disabled=["Ativo"]
            )
            
            if st.button("Salvar Alterações da Carteira", type="primary"):
                novas_alocacoes = {}
                for index, row in edited_df.iterrows():
                    novas_alocacoes[row["Ativo"]] = float(row["Alocação Desejada (%)"])
                
                salvar_hold_config_firebase(user_id, {"ativos": novas_alocacoes})
                st.success("Configurações atualizadas com sucesso!")
                st.rerun()
            
    with tab_gestao:
        st.subheader("Adicionar Ativo")
        with st.form("form_add_hold_asset"):
            ticker = st.text_input("Ticker do Ativo", placeholder="Ex: BTC, ETH, SOL").upper()
            pct = st.number_input("Alocação Desejada (%)", min_value=0.1, max_value=100.0, step=1.0)
            
            submit = st.form_submit_button("Salvar na Carteira", type="primary", use_container_width=True)
            if submit:
                if not ticker:
                    st.error("Informe o Ticker do ativo.")
                else:
                    ativos_alocacao[ticker] = pct
                    salvar_hold_config_firebase(user_id, {"ativos": ativos_alocacao})
                    st.success(f"{ticker} atualizado para {pct}% de alocação.")
                    st.rerun()
                    
        if ativos_alocacao:
            st.divider()
            st.markdown("##### Remover Ativo")
            ativo_remover = st.selectbox("Selecione o ativo a remover", options=list(ativos_alocacao.keys()))
            if st.button("Remover", type="secondary"):
                del ativos_alocacao[ativo_remover]
                salvar_hold_config_firebase(user_id, {"ativos": ativos_alocacao})
                st.rerun()
