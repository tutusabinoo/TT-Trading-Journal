import streamlit as st
import pandas as pd
from modules.database_manager import get_alunos_compartilhados, load_trades_df
from logic.calculator import calculate_win_rate

def show_mentees() -> None:
    """Página exclusiva para Mentores visualizarem trades dos alunos."""
    st.title(":material/supervised_user_circle: Área do Mentor")
    st.caption("Visão educacional e técnica. Dados financeiros (USD) dos alunos são mantidos em sigilo.")
    st.markdown("---")

    alunos = get_alunos_compartilhados()
    if not alunos:
        st.info("Nenhum aluno está compartilhando o histórico no momento.")
        return

    tab_individual, tab_comunidade = st.tabs(['Individual', 'Estatísticas Gerais'])
    
    with tab_individual:
        # Preparar opções para o selectbox
        opcoes_alunos = {}
        for a in alunos:
            email_str = a.get("email", "Sem E-mail")
            nome_str = a.get("nome", "")
            if not nome_str:
                nome_str = a.get("display_name", "")
            if not nome_str:
                nome_str = a.get("username", "")
                
            if nome_str:
                label = f"{nome_str} ({email_str})"
            else:
                label = f"{email_str} (ID: {a['user_id'][:6]}...)"
            opcoes_alunos[label] = a['user_id']

        aluno_selecionado = st.selectbox("Selecione o Aluno", options=list(opcoes_alunos.keys()))
        
        if aluno_selecionado:
            target_uid = opcoes_alunos[aluno_selecionado]
            
            # Carrega os trades do aluno selecionado
            df_aluno = load_trades_df(target_user_id=target_uid)
            
            if df_aluno.empty:
                st.warning("Este aluno ainda não possui trades registrados.")
            else:
                st.markdown(f"### Desempenho Técnico de **{aluno_selecionado.split(' ')[0]}**")
                
                # MÉTIRICAS (Apenas em R)
                total_trades = len(df_aluno)
                soma_r = df_aluno["resultado_r"].sum()
                win_rate = calculate_win_rate(df_aluno, use_r=True, valor_risco_usd=0.0)
                wr_text = f"{win_rate:.1f}%" if win_rate is not None else "--"
                
                col1, col2, col3 = st.columns(3)
                with col1:
                    st.metric("Total de Trades", total_trades)
                with col2:
                    st.metric("Acumulado em R", f"{soma_r:.2f} R")
                with col3:
                    st.metric("Win Rate", wr_text)
                    
                st.markdown("---")
                st.subheader("Histórico de Operações (Visão Técnica)")
                
                # Filtragem de colunas para garantir privacidade
                colunas_permitidas = [
                    "data", "ativo", "tipo", "resultado_r", "setup", 
                    "motivo_stop", "erro_comum", "licao_do_dia", "imagem_url"
                ]
                
                # Garantir que as colunas existam no dataframe antes de filtrar
                colunas_presentes = [c for c in colunas_permitidas if c in df_aluno.columns]
                df_exibicao = df_aluno[colunas_presentes].copy()
                
                # Melhorar a exibição da tabela
                if "data" in df_exibicao.columns:
                    df_exibicao["data"] = pd.to_datetime(df_exibicao["data"]).dt.strftime("%d/%m/%Y")
                    
                # Renomear colunas para a interface (somente as que existem)
                renames = {
                    "data": "Data",
                    "ativo": "Ativo",
                    "tipo": "Direção",
                    "resultado_r": "Resultado (R)",
                    "setup": "Setup",
                    "motivo_stop": "Motivo Stop",
                    "erro_comum": "Erro Comum",
                    "licao_do_dia": "Lição do Dia"
                }
                df_exibicao.rename(columns={k: v for k, v in renames.items() if k in df_exibicao.columns}, inplace=True)
                
                # Formatar a coluna Resultado (R)
                if "Resultado (R)" in df_exibicao.columns:
                    df_exibicao["Resultado (R)"] = df_exibicao["Resultado (R)"].apply(lambda x: f"{x:.2f} R" if pd.notna(x) else "0.00 R")
                    
                st.dataframe(
                    df_exibicao,
                    use_container_width=True,
                    hide_index=True
                )
                
    with tab_comunidade:
        st.info(':material/analytics: Em Desenvolvimento: Esta tela servirá para exibir estatísticas que calculem o desempenho em geral da comunidade, consolidando os dados de todos os alunos que autorizaram o compartilhamento.')
