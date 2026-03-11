import streamlit as st
import pytz
from datetime import datetime
import pandas as pd

def show_educational() -> None:
    aba_ativa = st.session_state.get("edu_tab", "Checklist")

    if "Checklist" in aba_ativa:
        st.title(":material/fact_check: Checklist para Entradas")

        tab_detalhado, tab_resumido, tab_bloqueios = st.tabs(['Alpha Detalhado', 'Alpha Resumido', 'Bloqueios (Não Operar)'])

        with tab_detalhado:
            with st.expander(":material/troubleshoot: 1 - CONTEXTO (SEM ISSO NÃO OPERA)", expanded=True):
                st.write("**Estrutura clara no HTF (TFs analíticos)**")
                st.write("- Há uma tendência definida? (HH/HL ou LH/LL)?")
                st.write("- Ou range bem definido?")
                st.error("Não tem contexto? NÃO OPERA!", icon=":material/block:")
                
                st.write("**O preço está em um POI no TF analítico?**")
                st.write("- OB é válido?")
                st.write("- Deixou um FVG relevante após OB formado?")
                st.write("- Tem liquidez externa próxima?")
                st.error("Se não está na região → NÃO OPERA!", icon=":material/block:")
                
                st.write("**Há uma liquidez clara no mercado?**")
                st.write("- Equal Highs/lows?")
                st.write("- PDH/PDL?")
                st.write("- Liquidez interna bem definida?")
                st.error("Se não tem liquidez → NÃO OPERA!", icon=":material/block:")

            with st.expander(":material/ads_click: 2 - INTENÇÃO (SMART MONEY AGINDO)"):
                st.write("**Houve captura de liquidez? (sweep)?**")
                st.write("- Pavio claro?")
                st.write("- Rejeição/Absorção?")
                st.write("- Varreu stops?")
                st.error("Se não varreu, NÃO OPERA!", icon=":material/block:")

                st.write("**Houve deslocamento do preço?**")
                st.write("- Candle forte?")
                st.write("- Quebra de estrutura limpa?")
                st.write("- Ineficiência gerada?")
                st.error("Se não teve um movimento direcional (no qual percebemos que o institucional agiu), NÃO OPERE!", icon=":material/block:")

                st.write("**Houve quebra de estrutura válida?**")
                st.write("- BOS que antecedeu o CHoCH?")
                st.write("- CHoCH válido?")
                st.error("Se não tem quebra, NÃO OPERE!", icon=":material/block:")

            with st.expander(":material/fact_check: 3 - VALIDAÇÃO / EXECUÇÃO"):
                st.write("**O OB/FVG é válido?**")
                st.write("- Houve sweep (captura de liqudez) antes?")
                st.write("- Houve deslocamento do preço pós sweep (captura de liqudez)?")
                st.write("- Quebrou a estrutrura?")
                st.error("Se não tem essas 3 coisas, NÃO É UM POI!", icon=":material/block:")

                st.write("**O preço está mitigando um POI?**")
                st.write("- Mitigação?")
                st.write("- Retorno ao desequilibrio?")
                st.error("Se entrou no vazio, ERRO!", icon=":material/block:")

                st.write("**POSICIONAMENTO**")
                st.write("- Está em zona de OTE? (Compra = Discount / Venda = Premium)")
                st.write("- Existe liquidez na ponta oposta como alvo? (PDH/PDL, Equal Highs/Lows, Liquidez externa)")
                st.error("Sem alvo? Cuidado! (veja se da pelo menos 3x1)", icon=":material/block:")

                st.write("**EXECUÇÃO**")
                st.write("- Entrada no micro (LTF) tem estrutura? (Fez CHoCH no micro? BOS no micro?)")
                st.error("Sem gatilho? NÃO ENTRA!", icon=":material/block:")
                
                st.write("- R/R mínimo de 3:1?")
                st.error("Menor que isso, NÃO ENTRA!", icon=":material/block:")
                
                st.write("- Stop claro? (Atrás da liquidez, Atras do OB, Último topo)")
                st.error("Stop sem lógica = tigrinho", icon=":material/block:")

                st.write("**TEMPO (EXTRA)**")
                st.write("- Em qual sessão está? Londres ou NY → ok!")
                st.error("Ásia? MUITO CUIDADO!", icon=":material/block:")
                
                st.write("- Notou se há um PO3? Acumulou? Manipulou? Distribuiu?")

                st.write("**PILARES PRINCIPAIS**")
                st.write("- Liquidez")
                st.write("- Deslocamento do preço")
                st.write("- Estrutura")
                st.write("- POI")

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
        
        # Criação das abas para a Biblioteca
        tab_tecnica, tab_grafica, tab_institucional, tab_elliot, tab_risco = st.tabs([
            'Análise Técnica', 
            'Análise Gráfica', 
            'Análise Institucional', 
            'Ondas de Elliot', 
            'Gestão de Risco'
        ])

        with tab_tecnica:
            st.info(':material/construction: EM DESENVOLVIMENTO: Conteúdo de Análise Técnica.', icon=":material/engineering:")

        with tab_grafica:
            st.info(':material/construction: EM DESENVOLVIMENTO: Conteúdo de Análise Gráfica.', icon=":material/engineering:")

        with tab_institucional:
            st.info(':material/construction: EM DESENVOLVIMENTO: Conteúdo de Análise Institucional.', icon=":material/engineering:")

        with tab_elliot:
            st.info(':material/construction: EM DESENVOLVIMENTO: Conteúdo de Estudo de ciclos e contagem de ondas de Elliot.', icon=":material/engineering:")

        with tab_risco:
            st.info(':material/construction: EM DESENVOLVIMENTO: Conteúdo de Gestão de Risco.', icon=":material/engineering:")