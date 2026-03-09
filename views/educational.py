import streamlit as st
import pytz
from datetime import datetime
import pandas as pd

def show_educational() -> None:
    aba_ativa = st.session_state.get("edu_tab", "Checklist")

    if "Checklist" in aba_ativa:
        st.title(":material/fact_check: Checklist para Entradas")
        
        if st.button('Limpar Checklist'):
            for key in st.session_state.keys():
                if key.startswith('chk_'):
                    st.session_state[key] = False
            st.rerun()

        tab_detalhado, tab_resumido, tab_bloqueios = st.tabs(['Alpha Detalhado', 'Alpha Resumido', 'Bloqueios (Não Operar)'])

        with tab_detalhado:
            with st.expander(":material/troubleshoot: 1 - CONTEXTO (SEM ISSO NÃO OPERA)", expanded=True):
                st.write("**Estrutura clara no HTF (TFs analíticos)**")
                st.checkbox("Há uma tendência definida? (HH/HL ou LH/LL)?", key="chk_chk_1")
                st.checkbox("Ou range bem definido?", key="chk_chk_2")
                st.error("Não tem contexto? NÃO OPERA!", icon=":material/block:")
                
                st.write("**O preço está em um POI no TF analítico?**")
                st.checkbox("OB é válido?", key="chk_chk_3")
                st.checkbox("Deixou um FVG relevante após OB formado?", key="chk_chk_4")
                st.checkbox("Tem liquidez externa próxima?", key="chk_chk_5")
                st.error("Se não está na região → NÃO OPERA!", icon=":material/block:")
                
                st.write("**Há uma liquidez clara no mercado?**")
                st.checkbox("Equal Highs/lows?", key="chk_chk_6")
                st.checkbox("PDH/PDL?", key="chk_chk_7")
                st.checkbox("Liquidez interna bem definida?", key="chk_chk_8")
                st.error("Se não tem liquidez → NÃO OPERA!", icon=":material/block:")

            with st.expander(":material/ads_click: 2 - INTENÇÃO (SMART MONEY AGINDO)"):
                st.write("**Houve captura de liquidez? (sweep)?**")
                st.checkbox("Pavio claro?", key="chk_chk_9")
                st.checkbox("Rejeição/Absorção?", key="chk_chk_10")
                st.checkbox("Varreu stops?", key="chk_chk_11")
                st.error("Se não varreu, NÃO OPERA!", icon=":material/block:")

                st.write("**Houve deslocamento do preço?**")
                st.checkbox("Candle forte?", key="chk_chk_12")
                st.checkbox("Quebra de estrutura limpa?", key="chk_chk_13")
                st.checkbox("Ineficiência gerada?", key="chk_chk_14")
                st.error("Se não teve um movimento direcional (no qual percebemos que o institucional agiu), NÃO OPERE!", icon=":material/block:")

                st.write("**Houve quebra de estrutura válida?**")
                st.checkbox("BOS que antecedeu o CHoCH?", key="chk_chk_15")
                st.checkbox("CHoCH válido?", key="chk_chk_16")
                st.error("Se não tem quebra, NÃO OPERE!", icon=":material/block:")

            with st.expander(":material/fact_check: 3 - VALIDAÇÃO / EXECUÇÃO"):
                st.write("**O OB/FVG é válido?**")
                st.checkbox("Houve sweep (captura de liqudez) antes?", key="chk_chk_17")
                st.checkbox("Houve deslocamento do preço pós sweep (captura de liqudez)?", key="chk_chk_18")
                st.checkbox("Quebrou a estrutrura?", key="chk_chk_19")
                st.error("Se não tem essas 3 coisas, NÃO É UM POI!", icon=":material/block:")

                st.write("**O preço está mitigando um POI?**")
                st.checkbox("Mitigação?", key="chk_chk_20")
                st.checkbox("Retorno ao desequilibrio?", key="chk_chk_21")
                st.error("Se entrou no vazio, ERRO!", icon=":material/block:")

                st.write("**POSICIONAMENTO**")
                st.checkbox("Está em zona de OTE? (Compra = Discount / Venda = Premium)", key="chk_chk_22")
                st.checkbox("Existe liquidez na ponta oposta como alvo? (PDH/PDL, Equal Highs/Lows, Liquidez externa)", key="chk_chk_23")
                st.error("Sem alvo? Cuidado! (veja se da pelo menos 3x1)", icon=":material/block:")

                st.write("**EXECUÇÃO**")
                st.checkbox("Entrada no micro (LTF) tem estrutura? (Fez CHoCH no micro? BOS no micro?)", key="chk_chk_24")
                st.error("Sem gatilho? NÃO ENTRA!", icon=":material/block:")
                
                st.checkbox("R/R mínimo de 3:1?", key="chk_chk_25")
                st.error("Menor que isso, NÃO ENTRA!", icon=":material/block:")
                
                st.checkbox("Stop claro? (Atrás da liquidez, Atras do OB, Último topo)", key="chk_chk_26")
                st.error("Stop sem lógica = tigrinho", icon=":material/block:")

                st.write("**TEMPO (EXTRA)**")
                st.checkbox("Em qual sessão está? Londres ou NY → ok!", key="chk_chk_27")
                st.error("Ásia? MUITO CUIDADO!", icon=":material/block:")
                
                st.checkbox("Notou se há um PO3? Acumulou? Manipulou? Distribuiu?", key="chk_chk_28")

                st.write("**PILARES PRINCIPAIS**")
                st.checkbox("Liquidez", key="chk_chk_29")
                st.checkbox("Deslocamento do preço", key="chk_chk_30")
                st.checkbox("Estrutura", key="chk_chk_31")
                st.checkbox("POI", key="chk_chk_32")

        with tab_resumido:
            col1, col2 = st.columns(2)
            with col1:
                st.info("**Antes de entrar:**\n\n"
                        "- Tem liquidez clara?\n"
                        "- Teve sweep (captura de liquidez)?\n"
                        "- Teve CHOCH válido?\n"
                        "- Está em OB válido?", icon=":material/check_circle:")
            with col2:
                st.info("**Continuando:**\n\n"
                        "- Está em premium/discount correto?\n"
                        "- Tem alvo claro?\n"
                        "- Tem 3:1?\n"
                        "- Está no contexto certo?", icon=":material/check_circle:")

        with tab_bloqueios:
            st.warning("""
            **Meio do range**
            
            **Sem captura de liquidez** = sem institucional(sweep)
            
            **Sem deslocamento** = mercado lento = sem ação institucional
            
            **CHoCH no meio do nada?** fake!
            
            **Fora do POI** = entrada sem contexto = stop
            
            **Contra premium/discount** = compra caro/vende barato
            
            **Sem alvo claro** = não sabe onde sair (cuidado)
            
            **R/R ruim < 3:1** → trabalhando contra a matemática = longo prazo FUMO!
            
            **Reversão na Ásia?** Baixa probabilidade de ser!
            
            **Liquidez já foi limpada** = trade atrasado
            
            **Estrutura confusa?** Dúvida = não entra
            
            **Sem confluência?** 1 fator sozinho não vale nada
            
            **Quer forçar trade?** Já perdeu!
            """, icon=":material/block:")

        st.markdown("---")
        st.success("""
        ### Definição de Trade Perfeito
        
        **Um trade só existe quando:**
        1. Liquidez foi capturada
        2. Houve deslocamento
        3. Estrutura mudou
        4. Está em POI
        5. Está em zona correta (premium/discount)
        6. Tem alvo claro
        7. Tem 3:1
        8. Tem gatilho
        
        *Se faltar algo → é cenário, não trade*
        """, icon=":material/check_circle:")

    elif "Calendário" in aba_ativa:
        st.title(":material/calendar_month: Painel Macro Econômico")
        
        # Cabeçalho
        col1, col2 = st.columns([3, 1], vertical_alignment="center") 
        with col1:
            tz_brt = pytz.timezone('America/Sao_Paulo')
            st.write(f"**Data:** {datetime.now(tz_brt).strftime('%d/%m/%Y')}")

        st.markdown("---")

        st.info(':material/construction: EM DESENVOLVIMENTO: Esta seção está sendo reestruturada para garantir maior estabilidade nos dados macro.')

    else:
        st.title(":material/menu_book: Biblioteca de Estudos")
        st.info(':material/construction: EM DESENVOLVIMENTO: Esta seção servirá para guiar seu plano de trade e estudos.')