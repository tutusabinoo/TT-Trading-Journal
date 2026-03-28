import streamlit as st
from modules.database_manager import get_all_accounts, get_active_account
from views.dashboard import show_dashboard
from views.history import show_history
from views.imports import show_imports
from views.accounts import show_accounts
from views.landing import show_vitrine, show_contato

st.set_page_config(
    page_title="TT Trading Terminal",
    page_icon="https://cdn-icons-png.flaticon.com/512/15753/15753726.png",
    layout="wide",
    initial_sidebar_state="expanded",
)

def inject_dark_theme() -> None:
    st.markdown(
        """
        <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');
        
        html, body, [class*="css"] {
            font-family: 'Inter', sans-serif;
        }
        
        /* Modern Dark Background */
        .stApp { background-color: #0e1117; color: #ffffff; }
        .main { background-color: #0e1117; }
        
        /* Remove Top Padding */
        .block-container { 
            padding-top: 2rem !important; 
            padding-bottom: 2rem; 
        }

        /* Metric Cards */
        .metric-card {
            background: #1a1e23;
            border-radius: 8px;
            border: 1px solid #2d3748;
            padding: 1.25rem 1.5rem;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.3);
            transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        .metric-card:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 12px rgba(0, 0, 0, 0.4);
            border-color: #4a5568;
        }
        .metric-label {
            font-size: 0.8rem;
            text-transform: uppercase;
            letter-spacing: 0.1em;
            color: #a0aec0;
            margin-bottom: 0.5rem;
            font-weight: 600;
        }
        .metric-value {
            font-size: 1.8rem;
            font-weight: 700;
            color: #f7fafc;
        }
        .metric-value.profit { color: #39ff14; text-shadow: 0 0 10px rgba(57, 255, 20, 0.3); }
        .metric-value.loss { color: #ff4040; text-shadow: 0 0 10px rgba(255, 64, 64, 0.3); }
        .metric-subvalue { font-size: 0.95rem; color: #718096; margin-top: 0.25rem; }
        
        /* Buttons */
        .stButton > button {
            border-radius: 8px !important;
            font-weight: 600 !important;
            transition: all 0.2s ease !important;
        }
        
        /* Primary button usually has green tint in default streamlit, let's force styling if needed later */
        
        /* Calendar Cells */
        .calendar-cell {
            width: 1.4rem; height: 1.4rem; display: inline-block;
            border-radius: 4px; margin: 2px;
            box-shadow: inset 0 0 0 1px rgba(255,255,255,0.05);
        }
        .calendar-win { background: #39ff14; color: #000 !important; font-weight: 700; }
        .calendar-loss { background: #ff4040; color: #fff !important; font-weight: 700; }
        .calendar-neutral { background: #4a5568; }
        
        /* Sidebar Title Gradient */
        .sidebar-title {
            background: linear-gradient(135deg, #39ff14 0%, #00bfff 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            font-size: 1.8rem !important;
            font-weight: 800 !important;
            margin-bottom: 1rem;
            text-align: center;
        }
        </style>
        """,
        unsafe_allow_html=True,
    )

from database.firebase_manager import auth, buscar_config_firebase, enviar_email_redefinicao
from logic.calculator import compute_valor_risco_usd
import time

@st.dialog("Redefinir Senha")
def _esqueci_senha_dialog():
    st.markdown("Insira o seu e-mail abaixo. Se houver uma conta associada, você receberá um link seguro para criar uma nova senha.")
    email_rec = st.text_input("Seu E-mail")
    if st.button("Enviar E-mail de Recuperação", type="primary", use_container_width=True):
        if "@" in email_rec and "." in email_rec:
            try:
                enviar_email_redefinicao(email_rec)
            except Exception:
                # Segurança: Ocultar o erro original do Firebase para evitar enumeração de usuários
                pass
            st.success("Se este e-mail for válido, um link de redefinição foi enviado.")
            time.sleep(2.5)
            st.rerun()
        else:
            st.error("Digite um e-mail válido.")

def tela_login() -> None:
    """Interface de Login simulando um SaaS (Invite-Only)."""
    col1, col2, col3 = st.columns([1, 2, 1])
    
    with col2:
        st.markdown("<br><br>", unsafe_allow_html=True)
        st.title(":material/lock: TT Trading Terminal")
        st.markdown("**Acesso ao Sistema**")
        st.markdown("Bem-vindo de volta! Por favor, faça login na sua conta.")
        
        with st.form("login_form"):
            email = st.text_input("E-mail", placeholder="seu@email.com")
            senha = st.text_input("Senha", type="password", placeholder="********")
            
            submit = st.form_submit_button("Entrar", use_container_width=True)
            
            if submit:
                if "@" in email and "." in email:
                    try:
                        user = auth.sign_in_with_email_and_password(email, senha)
                        st.session_state['user_id'] = user['localId']
                        st.session_state['user_email'] = email
                        st.session_state['autenticado'] = True
                        st.rerun()
                    except Exception:
                        # Segurança Anti-enumeração
                        st.error("Falha no login. Verifique o e-mail ou a senha informada.")
                else:
                    st.error("Por favor, insira um e-mail válido.")
                    
        if st.button("Esqueci a senha", type="tertiary" if hasattr(st, "button") else "secondary", use_container_width=True):
            _esqueci_senha_dialog()


def main() -> None:
    inject_dark_theme()
    
    # --- TOP LEVEL NAVIGATION ---
    if "app_section" not in st.session_state:
        st.session_state.app_section = "Início"
        
    st.sidebar.markdown(
        f'''
        <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; margin-bottom: 20px; padding: 10px 0;">
            <img src="https://cdn-icons-png.flaticon.com/512/15753/15753726.png" width="45" style="filter: drop-shadow(0px 4px 10px rgba(0,255,163,0.3)); margin-bottom: 10px;">
            <div style="line-height: 1.1;">
                <span style="font-size: 1.4rem; font-weight: 800; background: linear-gradient(45deg, #00FFA3, #0075FF); -webkit-background-clip: text; -webkit-text-fill-color: transparent; font-family: 'Inter', sans-serif; text-transform: uppercase;">TT Trading Terminal</span>
            </div>
        </div>
        ''', 
        unsafe_allow_html=True
    )
    
    section_icons = {
        "Vitrine": ":material/storefront:",
        "Contato": ":material/contact_support:",
        "Acesso ao Sistema": ":material/login:"
    }
    
    st.sidebar.markdown("### NAVEGAÇÃO")
    
    if st.sidebar.button("Início", use_container_width=True, type="primary" if st.session_state.app_section == "Vitrine" else "secondary"):
        st.session_state.app_section = "Início"
        st.rerun()
        
    if st.sidebar.button("Contato", use_container_width=True, type="primary" if st.session_state.app_section == "Contato" else "secondary"):
        st.session_state.app_section = "Contato"
        st.rerun()
        
    if st.sidebar.button("Acesso ao Sistema", use_container_width=True, type="primary" if st.session_state.app_section == "Acesso ao Sistema" else "secondary"):
        st.session_state.app_section = "Acesso ao Sistema"
        st.rerun()

    # --- Render Sections ---
    if st.session_state.app_section == "Início":
        show_vitrine()
        return
    elif st.session_state.app_section == "Contato":
        show_contato()
        return
    
    # Se chegamos aqui, a seção é "Acesso ao Sistema"
    if not st.session_state.get('autenticado', False) or 'user_id' not in st.session_state:
        tela_login()
        return

    if "is_admin" not in st.session_state or "user_name" not in st.session_state:
        user_config = buscar_config_firebase(st.session_state.get('user_id')) or {}
        st.session_state.user_name = user_config.get("nome", "")
        if not st.session_state.user_name:
            st.session_state.user_name = user_config.get("display_name", "")
        if not st.session_state.user_name:
            st.session_state.user_name = user_config.get("username", "")

        if st.session_state.get('user_email') == "arthursabino08@gmail.com":
            st.session_state.is_admin = True
        else:
            st.session_state.is_admin = user_config.get("is_adm", False)

    # --- TOP NAVBAR ---
    st.markdown(
        """
        <style>
        /* Ajuste fino para a navbar não ocupar muito espaço vertical */
        div[data-testid="stHorizontalBlock"] {
            margin-bottom: -1rem;
        }
        /* Garantir alinhamento do popover à direita */
        .user-menu-btn button {
            float: right;
            border: none !important;
            background: transparent !important;
        }
        </style>
        """, unsafe_allow_html=True
    )
    
    # Definição e inicialização segura de variáveis de estado
    if "app_mode" not in st.session_state:
        st.session_state.app_mode = "Trader"
        
    if "modo_global" not in st.session_state:
        st.session_state.modo_global = (st.session_state.app_mode == "Hodler")
        
    if "current_page" not in st.session_state:
        st.session_state.current_page = "Visão Geral"

    def mode_changed():
        if st.session_state.get("modo_global", False):
            st.session_state.app_mode = "Hodler"
            if st.session_state.get("current_page") not in ["Configurações Hodler", "Lançar Holds", "Histórico de Holds", "Dashboard Portfolio"]:
                st.session_state.current_page = "Dashboard Portfolio"
        else:
            st.session_state.app_mode = "Trader"
            if st.session_state.get("current_page") not in ["Visão Geral", "Execução", "Histórico", "Lançar Trade", "Gerenciar Contas", "Mentor", "Educacional", "Mentorados"]:
                st.session_state.current_page = "Visão Geral"

    col1, col2 = st.columns([10, 1])
    with col2:
        with st.popover(":material/account_circle:"):
            display_name = st.session_state.get('user_name', '')
            sidebar_label = f"Olá, {display_name}" if display_name else st.session_state.user_email
            st.markdown(f"<span style='color: #a0aec0; font-size: 0.85rem;'>{sidebar_label}</span>", unsafe_allow_html=True)
            
            st.markdown("---")
            st.markdown("**Ambiente de Trabalho**")
            
            modo_selecionado = st.toggle(
                "Modo Hodler", 
                key="modo_global", 
                on_change=mode_changed,
                help="Alterne entre operações de curto prazo e gestão de patrimônio."
            )
            
            status_modo = "Hodler" if st.session_state.get("modo_global", False) else "Trader"
            st.caption(f"Você está no modo: **{status_modo}**")
            st.markdown("---")
            
            if st.button(":material/logout: Sair", type="primary", use_container_width=True):
                st.session_state.clear()
                st.rerun()
    
    st.markdown("---")

    st.sidebar.markdown(
    f'''
    <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; margin-bottom: 30px; padding: 10px 0;">
        <img src="https://cdn-icons-png.flaticon.com/512/15753/15753726.png" width="55" style="filter: drop-shadow(0px 4px 10px rgba(0,255,163,0.3)); margin-bottom: 10px;">
        <div style="line-height: 1.1;">
            <span style="
                display: block;
                font-size: 1.8rem; 
                font-weight: 800; 
                background: linear-gradient(45deg, #00FFA3, #0075FF);
                -webkit-background-clip: text;
                -webkit-text-fill-color: transparent;
                font-family: 'Inter', sans-serif;
                letter-spacing: -1px;
                text-transform: uppercase;
            ">TT Trading</span>
            <span style="
                display: block;
                font-size: 1.1rem; 
                font-weight: 400; 
                color: #a0aec0; 
                font-family: 'Inter', sans-serif;
                letter-spacing: 4px;
                text-transform: uppercase;
                margin-top: -5px;
            ">Terminal</span>
        </div>
    </div>
    ''', 
    unsafe_allow_html=True
)
    st.sidebar.markdown("---")

    # --- Gerenciamento de Sub-Contas (Firestore) ---
    accounts = get_all_accounts()
    
    if not st.session_state.modo_global:
        if accounts:
            active_account = get_active_account()
            active_idx = next((i for i, acc in enumerate(accounts) if acc.id == active_account.id), 0)
            
            st.sidebar.markdown('### :material/account_balance_wallet: Selecionar Conta Ativa')
            
            def account_changed():
                selected = st.session_state.sidebar_global_account_selector
                for a in st.session_state._all_accounts_cache:
                    if a.nome == selected:
                        st.session_state.active_account_id = a.id
                        break
                        
            st.session_state._all_accounts_cache = accounts
            
            st.sidebar.selectbox(
                label="Sempre filtre por esta conta:",
                options=[acc.nome for acc in accounts],
                index=active_idx,
                key="sidebar_global_account_selector",
                label_visibility="collapsed",
                on_change=account_changed
            )
                    
            curr_acc = get_active_account()
            st.sidebar.caption(f"1R = ${curr_acc.valor_risco_usd:.2f} | Risco: {curr_acc.risco_pct}%")
            st.sidebar.write("")
        else:
            st.sidebar.warning("Nenhuma conta operacional.")
            st.sidebar.write("")



    # Navigation
    if st.session_state.get("app_mode", "Trader") == "Trader":
        if st.session_state.get("current_page") not in ["Visão Geral", "Execução", "Histórico", "Lançar Trade", "Gerenciar Contas", "Mentor", "Educacional", "Mentorados"]:
            st.session_state.current_page = "Visão Geral"

        st.sidebar.markdown("### :material/dashboard: DASHBOARD")
        if st.sidebar.button("Visão Geral", use_container_width=True): st.session_state.current_page = "Visão Geral"
        if st.sidebar.button("Execução ", use_container_width=True): st.session_state.current_page = "Execução"
        if st.sidebar.button("Histórico de Trades", use_container_width=True): st.session_state.current_page = "Histórico"
        
        st.sidebar.markdown("---")
        st.sidebar.markdown("### :material/school: EDUCACIONAL")
        if st.sidebar.button("Mentor de Trading IA", use_container_width=True): 
            st.session_state.current_page = "Mentor"
        if st.sidebar.button("Checklist para Entradas", use_container_width=True):
            st.session_state.current_page = "Educacional"
            st.session_state.edu_tab = "Checklist"
        if st.sidebar.button("Biblioteca", use_container_width=True):
            st.session_state.current_page = "Educacional"
            st.session_state.edu_tab = "Biblioteca"
        if st.sidebar.button("Calendário Macro", use_container_width=True):
            st.session_state.current_page = "Educacional"
            st.session_state.edu_tab = "Calendário"

        if st.session_state.get("is_admin", False):
            st.sidebar.markdown("---")
            st.sidebar.markdown("### :material/groups: MENTORIA")
            if st.sidebar.button("Mentorados", use_container_width=True): 
                st.session_state.current_page = "Mentorados"

        st.sidebar.markdown("---")
        st.sidebar.markdown("### :material/settings: OPERAÇÕES")
        if st.sidebar.button("Lançar Trade", use_container_width=True): st.session_state.current_page = "Lançar Trade"
        if st.sidebar.button("Configurações", use_container_width=True): st.session_state.current_page = "Gerenciar Contas"

    else:
        # Modo Hodler
        if st.session_state.get("current_page") not in ["Configurações Hodler", "Lançar Holds", "Histórico de Holds", "Dashboard Portfolio"]:
            st.session_state.current_page = "Dashboard Portfolio"

        st.sidebar.markdown("### :material/wallet: HODLER")
        if st.sidebar.button(":material/donut_large: Dashboard", use_container_width=True): st.session_state.current_page = "Dashboard Portfolio"
        if st.sidebar.button(":material/history: Histórico", use_container_width=True): st.session_state.current_page = "Histórico de Holds"
        
        st.sidebar.markdown("---")
        st.sidebar.markdown("### :material/settings: GERENCIAR")
        if st.sidebar.button(":material/add_circle: Lançar Holds", use_container_width=True): st.session_state.current_page = "Lançar Holds"
        if st.sidebar.button(":material/tune: Configurações", use_container_width=True): st.session_state.current_page = "Configurações Hodler"

    # --- Renderização das Páginas ---
    page = st.session_state.current_page

    if not accounts and page in ["Visão Geral", "Lançar Trade", "Histórico", "Execução"]:
        st.info("Você ainda não possui uma conta operacional. Vá em Configurações para criar a sua primeira.")
    else:
        if page == "Visão Geral":
            show_dashboard()
        elif page == "Execução":
            # Importamos e chamamos a função específica de execução
            from views.dashboard import render_execucao_tab
            render_execucao_tab()
        elif page == "Lançar Trade":
            show_imports()
        elif page == "Histórico":
            show_history()
        elif page == "Educacional":
            from views.educational import show_educational
            show_educational()
        elif page == "Mentor":
            from views.mentor import show_mentor
            show_mentor()
        elif page == "Mentorados":
            from views.mentees import show_mentees
            show_mentees()
        elif page == "Configurações Hodler":
            from views.hodler_config import render_hodler_config
            render_hodler_config()
        elif page == "Lançar Holds":
            from views.hodler_launch import render_hodler_launch
            render_hodler_launch()
        elif page == "Histórico de Holds":
            from views.hodler_history import render_hodler_history
            render_hodler_history()
        elif page == "Dashboard Portfolio":
            from views.hodler_dashboard import render_hodler_dashboard
            render_hodler_dashboard()
        else:
            show_accounts()

if __name__ == "__main__":
    main()