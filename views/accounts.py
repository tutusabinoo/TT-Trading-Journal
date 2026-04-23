import streamlit as st
import time
from modules.database_manager import get_all_accounts, create_account, save_account_config, delete_account, save_user_rules, get_user_rules, set_perfil_usuario, invite_mentor, revoke_mentor, get_mentors_list
from database.firebase_manager import criar_usuario_convite, enviar_email_redefinicao, buscar_config_firebase
from views.history import MOTIVOS_STOP

# Defina aqui o e-mail oficial do dono/admin do sistema
ADMIN_EMAIL = "arthursabino08@gmail.com"

def show_accounts() -> None:
    """Aba de Gerenciamento de Múltiplas Contas."""
    st.title(":material/manage_accounts: Gerenciar Contas")
    
    user_id = st.session_state.get('user_id')
    user_email = st.session_state.get('user_email', "")
    
    if not user_id:
        st.warning("Usuário não autenticado.")
        return

    accounts = get_all_accounts()

    if not accounts:
        st.info("👋 **Bem-vindo ao TT Terminal!** Você ainda não possui nenhuma conta operacional. Crie sua primeira conta abaixo para desbloquear o Dashboard e começar a registrar seus trades.")
    else:
        st.subheader("Contas Existentes")
        for acc in accounts:
            with st.expander(f"⚙️ Configurações da Conta: {acc.nome}", expanded=False):
                with st.form(f"form_account_{acc.id}"):
                    novo_nome = st.text_input("Nome da Conta", value=acc.nome)
                    nova_banca = st.number_input(
                        "Tamanho da Banca (USD)", 
                        min_value=10.0, 
                        value=float(acc.tamanho_banca_usd),
                        step=500.0,
                        format="%.2f"
                    )
                    novo_risco = st.number_input(
                        "% de Risco por Trade", 
                        min_value=0.1, 
                        max_value=100.0, 
                        value=float(acc.risco_pct),
                        step=0.1,
                        format="%.1f"
                    )
                    
                    novo_print = st.radio(
                        "O envio do print dos trades deve ser obrigatório?",
                        options=["Sim", "Não", "Apenas nos trades perdedores"],
                        index=["Sim", "Não", "Apenas nos trades perdedores"].index(acc.print_obrigatorio) if hasattr(acc, 'print_obrigatorio') else 1,
                        horizontal=True,
                        help="Define se o link da imagem será exigido ao lançar um trade manualmente."
                    )
                    
                    st.markdown("""
                        <style>
                        div[data-testid="stForm"] > div > div > div > div > div:nth-child(2) > div:nth-child(1) button {
                            background-color: #FF4B4B !important;
                            color: white !important;
                            border-color: #FF4B4B !important;
                        }
                        div[data-testid="stForm"] > div > div > div > div > div:nth-child(2) > div:nth-child(1) button:hover {
                            background-color: #e03a3a !important;
                            border-color: #e03a3a !important;
                        }
                        div[data-testid="stForm"] > div > div > div > div > div:nth-child(2) > div:nth-child(2) button {
                            width: 100% !important;
                        }
                        </style>
                        """, unsafe_allow_html=True)

                    c1, c2 = st.columns([1, 4])
                    with c1:
                        submitted_delete = st.form_submit_button("Excluir Conta")
                    with c2:
                        submitted_update = st.form_submit_button("Atualizar Conta", type="primary")

                    if submitted_update:
                        save_account_config(acc.id, novo_nome, nova_banca, novo_risco, novo_print)
                        st.success("Conta atualizada com sucesso.")
                        time.sleep(0.5)
                        st.rerun()
                        
                    if submitted_delete:
                        st.session_state["conta_para_deletar"] = acc.id
                        st.session_state["conta_nome_deletar"] = acc.nome
                        st.rerun()

    if "conta_para_deletar" in st.session_state:
        _confirmar_delecao_dialog(st.session_state["conta_para_deletar"], st.session_state["conta_nome_deletar"])

    st.markdown("---")
    st.subheader("Criar Nova Conta Operacional")
    
    with st.form("form_new_account", clear_on_submit=True):
        nome_new = st.text_input("Nome da Conta (ex: Mesa Prop 1, Conta Pessoal)")
        banca_new = st.number_input("Tamanho da Banca Inicial (USD)", min_value=10.0, value=10000.0, step=500.0, format="%.2f")
        risco_new = st.number_input("% de Risco Inicial por Trade", min_value=0.1, max_value=100.0, value=1.0, step=0.1, format="%.1f")
        print_new = st.radio(
            "O envio do print dos trades deve ser obrigatório? (Configuração Inicial)",
            options=["Sim", "Não", "Apenas nos trades perdedores"],
            index=1,
            horizontal=True
        )
        
        submitted_new = st.form_submit_button("Criar Conta", type="primary")
        
        if submitted_new:
            if not nome_new.strip():
                st.error("Por favor, informe um nome para a conta.")
            else:
                novo_id = create_account(nome_new.strip(), banca_new, risco_new, print_new)
                st.session_state.active_account_id = novo_id  # Auto seleciona a nova conta
                st.success("Conta criada com sucesso!")
                time.sleep(0.5)
                st.rerun()

    st.markdown("---")
    st.subheader(":material/settings: Personalização de Ações Corretivas")
    st.caption("Defina quais penitências ou ações automáticas o sistema deve sugerir quando você tomar stop por um Motivo Específico.")
    
    regras_atuais = get_user_rules()
    motivos_validos = [m for m in MOTIVOS_STOP if m.strip()]
    
    with st.form("form_action_rules", clear_on_submit=False):
        novas_regras = {}
        for motivo in motivos_validos:
            valor_padrao = regras_atuais.get(motivo, "")
            novas_regras[motivo] = st.text_input(f"Ação para '{motivo}'", value=valor_padrao)
            
        submitted_rules = st.form_submit_button("Salvar Regras Automáticas", type="primary")
        
        if submitted_rules:
            if save_user_rules(novas_regras):
                st.success("Regras personalizadas salvas com sucesso!")
                time.sleep(0.5)
                st.rerun()
            else:
                st.error("Erro ao salvar regras no banco de dados.")

    st.markdown("---")
    st.subheader(":material/share: Privacidade e Mentoria")
    
    # Busca a configuração atual
    user_config = buscar_config_firebase(user_id) or {}
    current_share = user_config.get("share_with_mentors", False)
    
    share_with_mentors = st.checkbox(
        "Compartilhar meu histórico de trades com mentores para fins didáticos (Valores financeiros serão ocultados)",
        value=current_share,
        help="Mentores verão apenas o RR, Ativo, Data, Setup, Motivo do Stop, Erro e Lição."
    )
    
    if share_with_mentors != current_share:
        if set_perfil_usuario(user_email, share_with_mentors):
            st.success("Preferência de compartilhamento atualizada!")
            time.sleep(1)
            st.rerun()

    # --- SESSÃO ADMIN: GESTÃO DE CONVITES ---
    if user_email == ADMIN_EMAIL:
        st.markdown("---")
        st.subheader(":material/admin_panel_settings: Gestão de Convites (Apenas Admin)")
        st.caption("Cadastre novos traders na plataforma informando o e-mail. Eles receberão um link seguro para definir a senha e acessar o sistema.")
        
        with st.form("form_invite_user", clear_on_submit=True):
            nome_convidado = st.text_input("Nome do Aluno/Username", placeholder="Ex: João Silva")
            email_convidado = st.text_input("E-mail do Novo Trader", placeholder="trader@email.com")
            submitted_invite = st.form_submit_button("Convidar para a Plataforma", type="primary")
            
            if submitted_invite:
                if "@" not in email_convidado or "." not in email_convidado:
                    st.error("Por favor, informe um e-mail válido para o convite.")
                else:
                    try:
                        criar_usuario_convite(email_convidado.strip(), nome_convidado.strip())
                        enviar_email_redefinicao(email_convidado.strip())
                        st.success(f"Convite enviado com sucesso para **{email_convidado}**!")
                        time.sleep(3)
                        st.rerun()
                    except Exception as e:
                        # Em área administrativa podemos expor o erro técnico logado
                        st.error(f"Não foi possível concluir o cadastro do usuário. Erro: {e}")

        st.markdown("### Promover a Mentor")
        with st.form("form_promote_mentor", clear_on_submit=True):
            email_mentor = st.text_input("E-mail do Usuário para Promover a Mentor", placeholder="mentor@email.com")
            submitted_mentor = st.form_submit_button("Conceder Acesso de Mentor", type="primary")
            
            if submitted_mentor:
                if "@" not in email_mentor or "." not in email_mentor:
                    st.error("Por favor, informe um e-mail válido.")
                else:
                    sucesso, msg = invite_mentor(email_mentor.strip())
                    if sucesso:
                        st.success(msg)
                    else:
                        st.error(msg)
                        
        st.markdown("### Mentores Ativos")
        mentores = get_mentors_list()
        
        if mentores:
            mentor_encontrado = False
            for m in mentores:
                email_m = m.get("email")
                if email_m == ADMIN_EMAIL:
                    continue # Master cannot be revoked here easily
                    
                mentor_encontrado = True
                nome_m = m.get("nome", "")
                label_m = f"**{nome_m}** ({email_m})" if nome_m else f"**{email_m}**"
                
                with st.container(border=True):
                    col_m1, col_m2 = st.columns([3, 1], vertical_alignment="center")
                    with col_m1:
                        st.markdown(label_m)
                    with col_m2:
                        if st.button("Revogar Acesso", key=f"revoke_{email_m}"):
                            st.session_state["mentor_para_revogar"] = email_m
                            st.rerun()
            if not mentor_encontrado:
                st.info("Nenhum mentor adicional ativo.")
        else:
            st.info("Nenhum mentor adicional ativo.")
            
    if "mentor_para_revogar" in st.session_state:
        _confirmar_revogacao_dialog(st.session_state["mentor_para_revogar"])

@st.dialog("Confirmar Revogação")
def _confirmar_revogacao_dialog(email):
    st.warning(f"Tem certeza que deseja revogar o acesso de Mentor de **{email}**?")
    
    col1, col2 = st.columns(2)
    with col1:
        if st.button("Cancelar", use_container_width=True):
            del st.session_state["mentor_para_revogar"]
            st.rerun()
            
    with col2:
        if st.button("Sim, Revogar", type="primary", use_container_width=True):
            sucesso, msg = revoke_mentor(email)
            if sucesso:
                st.success(msg)
                del st.session_state["mentor_para_revogar"]
                time.sleep(1)
                st.rerun()
            else:
                st.error(msg)

@st.dialog("Confirmar Exclusão")
def _confirmar_delecao_dialog(conta_id, conta_nome):
    st.warning(f"Tem certeza que deseja excluir permanentemente a conta **{conta_nome}** e perder o acesso aos trades atrelados a ela?")
    
    col1, col2 = st.columns(2)
    with col1:
        if st.button("Cancelar", use_container_width=True):
            del st.session_state["conta_para_deletar"]
            del st.session_state["conta_nome_deletar"]
            st.rerun()
            
    with col2:
        if st.button("Sim, Excluir", type="primary", use_container_width=True):
            if delete_account(conta_id):
                st.success(f"Conta '{conta_nome}' excluída.")
                if st.session_state.get("active_account_id") == conta_id:
                    del st.session_state["active_account_id"]
                del st.session_state["conta_para_deletar"]
                del st.session_state["conta_nome_deletar"]
                
                # Cleanup global accounts cache
                st.cache_data.clear()
                time.sleep(0.5)
                st.rerun()
            else:
                st.error("Erro ao deletar a conta.")
