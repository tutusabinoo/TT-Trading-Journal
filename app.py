import streamlit as st
from modules.database_manager import get_all_accounts, get_active_account
from views.dashboard import show_dashboard
from views.history import show_history
from views.imports import show_imports
from views.accounts import show_accounts

st.set_page_config(
    page_title="TT Trading Journal",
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

def tela_login() -> None:
    """Interface de Login simplificada simulando um SaaS."""
    col1, col2, col3 = st.columns([1, 2, 1])
    
    with col2:
        st.markdown("<br><br>", unsafe_allow_html=True)
        st.title(":material/lock: TT Trading Journal")
        st.markdown("Bem-vindo de volta! Por favor, faça login na sua conta.")
        
        with st.form("login_form"):
            email = st.text_input("E-mail", placeholder="seu@email.com")
            senha = st.text_input("Senha", type="password", placeholder="********")
            
            submit = st.form_submit_button("Entrar", use_container_width=True)
            
            if submit:
                if "@" in email and "." in email:
                    st.session_state['autenticado'] = True
                    st.rerun()
                else:
                    st.error("Por favor, insira um e-mail válido.")
                    
        if st.button("Esqueci a senha", type="tertiary" if hasattr(st, "button") else "secondary", use_container_width=True):
            st.info("Funcionalidade em desenvolvimento: O link de recuperação será enviado para o e-mail informado.")


def main() -> None:
    inject_dark_theme()
    
    if not st.session_state.get('autenticado', False):
        tela_login()
        return

    accounts = get_all_accounts()
    
    if not accounts:
        st.warning("Nenhuma conta encontrada. Crie uma conta inicial na aba 'Gerenciar Contas'.")
        show_accounts()
        return

    # Handle Active Account
    active_account = get_active_account()
    active_idx = next((i for i, acc in enumerate(accounts) if acc.id == active_account.id), 0)

    # Lógica de limpeza: Se houver trades órfãos, eles são atribuídos à conta agora selecionada
    from modules.database_manager import engine
    from sqlalchemy import text
    try:
        with engine.begin() as conn:
            conn.execute(
                text("UPDATE trades SET conta_id = :conta_idx WHERE conta_id IS NULL OR conta_id = 0"),
                {"conta_idx": active_account.id}
            )
    except Exception:
        pass
    
    st.sidebar.markdown('<div class="sidebar-title">TT Trading Journal</div>', unsafe_allow_html=True)
    st.sidebar.markdown('### :material/account_balance_wallet: Selecionar Conta Ativa')
    
    # Função para garantir rerun 100% nativo imediato na troca do selectbox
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
    st.sidebar.markdown("---")
    
    # Navigation
    if "current_page" not in st.session_state:
        st.session_state.current_page = "Visão Geral"

    st.sidebar.markdown("### :material/dashboard: DASHBOARD")
    if st.sidebar.button(":material/query_stats: Visão Geral", use_container_width=True): st.session_state.current_page = "Visão Geral"
    if st.sidebar.button(":material/history: Histórico de Trades", use_container_width=True): st.session_state.current_page = "Histórico"
    
    st.sidebar.markdown("---")
    st.sidebar.markdown("### :material/school: EDUCACIONAL")
    if st.sidebar.button(":material/fact_check: Checklist para Entradas", use_container_width=True):
        st.session_state.current_page = "Educacional"
        st.session_state.edu_tab = "Checklist"
    
    if st.sidebar.button(":material/menu_book: Biblioteca", use_container_width=True):
        st.session_state.current_page = "Educacional"
        st.session_state.edu_tab = "Biblioteca"

    st.sidebar.markdown("---")
    st.sidebar.markdown("### :material/settings: OPERAÇÕES")
    if st.sidebar.button(":material/add_circle: Lançar Trade", use_container_width=True): st.session_state.current_page = "Lançar Trade"
    if st.sidebar.button(":material/manage_accounts: Gerenciar Contas", use_container_width=True): st.session_state.current_page = "Gerenciar Contas"

    st.sidebar.markdown("<br><br><br>", unsafe_allow_html=True)
    if st.sidebar.button(":material/logout: Sair da Conta", type="primary", use_container_width=True):
        st.session_state['autenticado'] = False
        st.rerun()

    page = st.session_state.current_page

    # Passing active_account implicitly via session state database_manager OR explicitly if modified views later.
    if page == "Visão Geral":
        show_dashboard()
    elif page == "Lançar Trade":
        show_imports()
    elif page == "Histórico":
        show_history()
    elif page == "Educacional":
        from views.educational import show_educational
        show_educational()
    else:
        show_accounts()

if __name__ == "__main__":
    main()