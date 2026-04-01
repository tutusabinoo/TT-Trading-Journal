import streamlit as st
import os

def safe_image_loader(filename, **kwargs):
    """
    Carrega imagens de forma segura, garantindo compatibilidade entre sistemas 
    opercionais e tratando arquivos ausentes.
    """
    path = os.path.join("pics", filename)
    if os.path.exists(path):
        st.image(path, **kwargs)
    else:
        st.warning(f"⚠️ Imagem não encontrada: {path}")

def inject_landing_css():
    st.markdown("""
        <style>
        .landing-header {
            text-align: center;
            padding: 3rem 0;
            background: linear-gradient(135deg, #00FFA3 0%, #0075FF 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            font-size: 3.5rem;
            font-weight: 800;
            letter-spacing: -2px;
            margin-bottom: 1rem;
        }
        .landing-subtitle {
            text-align: center;
            color: #a0aec0;
            font-size: 1.2rem;
            max-width: 800px;
            margin: 0 auto 3rem auto;
            line-height: 1.6;
        }
        .landing-card {
            background: rgba(26, 30, 35, 0.6);
            backdrop-filter: blur(10px);
            border: 1px solid rgba(255, 255, 255, 0.1);
            border-radius: 16px;
            padding: 2rem;
            height: 100%;
            transition: all 0.3s ease;
            box-shadow: 0 10px 30px rgba(0,0,0,0.2);
        }
        .landing-card:hover {
            transform: translateY(-10px);
            border-color: #00FFA3;
            box-shadow: 0 15px 40px rgba(0, 255, 163, 0.15);
        }
        .card-icon {
            font-size: 2.5rem;
            margin-bottom: 1rem;
            background: linear-gradient(45deg, #00FFA3, #0075FF);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }
        .card-title {
            font-size: 1.4rem;
            font-weight: 700;
            margin-bottom: 0.75rem;
            color: #ffffff;
        }
        .card-text {
            color: #a0aec0;
            font-size: 0.95rem;
            line-height: 1.5;
        }
        
        /* Estilizacao Avancada de Imagens (Elevacao) */
        .stApp:has(.landing-header) .stImage img {
            background-color: #1E1E1E; /* Fundo levemente mais claro que o base */
            padding: 20px; /* Espacamento interno para criar o efeito de moldura */
            border: 2px solid #3e3e3e; /* Borda solida e discreta */
            border-radius: 15px; /* Cantos arredondados modernos */
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.7); /* Sombra densa para profundidade */
            transition: transform 0.3s ease, border-color 0.3s ease;
            margin-bottom: 1rem;
        }

        .stApp:has(.landing-header) .stImage img:hover {
            transform: scale(1.02);
            border-color: #00FFA3; /* Destaque na cor primaria no hover */
        }
        
        /* Ajuste de espacamento */
        .stApp:has(.landing-header) .stImage + div {
            margin-top: 1rem;
            margin-bottom: 2rem;
        }
        </style>
    """, unsafe_allow_html=True)

def show_vitrine():
    inject_landing_css()
    
    st.markdown('<div class="landing-header">O Terminal de Performance que Escala sua Mentoria</div>', unsafe_allow_html=True)
    st.markdown('<div class="landing-subtitle">Software especializado para auditoria tecnica e gestao escalavel de mentorados de trading.</div>', unsafe_allow_html=True)
    
    st.markdown("<br>", unsafe_allow_html=True)
    
    # Secao IA Mentor
    st.markdown("### Inteligencia Artificial")
    tab_ia1, tab_ia2 = st.tabs(["Arquitetura RAG", "Auditoria de Disciplina"])
    
    with tab_ia1:
        safe_image_loader("IA1.png")
        st.markdown("""
        **Tecnologia RAG (Retrieval-Augmented Generation):** Integracao direta com a base de conhecimento da mentoria. 
        A IA fundamenta respostas tecnicas citando conteudos especificos do material educacional.
        """)
        
    with tab_ia2:
        safe_image_loader("IA2.png")
        st.markdown("""
        **Validacao Algoritmica:** Auditoria automatizada de checklists operacionais. 
        Identificacao de criterios faltantes e desvios de execucao antes da entrada no mercado.
        """)

    st.markdown("---")

    # Secao Dashboards
    st.markdown("### Dashboards de Performance")
    tab_d1, tab_d2, tab_d3, tab_d4 = st.tabs(["Metricas Institucionais", "Analise Temporal", "Mapeamento de Erros", "Exposicao e Risco"])
    
    with tab_d1:
        safe_image_loader("dashboard1.png", use_container_width=True)
    with tab_d2:
        safe_image_loader("dashboard2.png", use_container_width=True)
        st.write("Monitoramento de performance por periodo e janelas de liquidez.")
    with tab_d3:
        safe_image_loader("dashboard3.png", use_container_width=True)
        st.write("Identificacao automatica de comportamentos recorrentes e falhas operacionais.")
    with tab_d4:
        safe_image_loader("dashboard4.png", use_container_width=True)
        st.write("Gestao de drawdown e profit factor com atualizacao em tempo real.")

    st.markdown("---")

    # Secao Area do Mentor
    col_mentor_img, col_mentor_txt = st.columns([2, 1])
    with col_mentor_img:
        safe_image_loader("Areadomentor.png")
    with col_mentor_txt:
        st.markdown("### Painel Administrativo")
        st.markdown("""
        **Auditoria de Mentorados:** Supervisao centralizada do desempenho tecnico de todos os alunos. 
        Acesso direto a historicos, checklists e metricas disciplinares para feedbacks de alta precisao baseados em dados reais.
        """)

    st.markdown("---")

    # Secao Educacional
    col_edu_txt, col_edu_img = st.columns([1, 2])
    with col_edu_txt:
        st.markdown("### Modulo Educacional")
        st.markdown("""
        **Biblioteca Centralizada:** Gestao de ativos educacionais, materiais de apoio e calendarios macroeconomicos. 
        Toda a estrutura necessaria para a evolucao do aluno dentro de um unico ecossistema.
        """)
    with col_edu_img:
        safe_image_loader("Educacional1.png")

    st.markdown("<br><br>", unsafe_allow_html=True)
    
    if st.button("Comecar Agora", type="primary", use_container_width=True):
        st.session_state.app_section = "Acesso ao Sistema"
        st.rerun()

def show_contato():
    inject_landing_css()
    
    st.header("Contato e Parcerias")
    
    st.markdown("**E-mail Profissional**")
    st.markdown("[arthursabino08@gmail.com](mailto:arthursabino08@gmail.com)")
    
    st.markdown("<br>", unsafe_allow_html=True)
    
    st.markdown("**Perfil Profissional**")
    st.markdown("""
    Idealizador do **TT Trading Terminal**, apaixonado por tecnologia e mercados financeiros. 
    Minha missão é democratizar ferramentas profissionais de trading através da inteligência de dados e IA.
    """)
    
    st.markdown("<br>", unsafe_allow_html=True)
    st.link_button("Conectar no LinkedIn", "https://www.linkedin.com/in/arthur-vasconcelos-a10603263/", type="primary", use_container_width=True)

    st.markdown("<br><br>", unsafe_allow_html=True)
    st.divider()
    st.caption("Desenvolvido por Arthur Sabino 2026")
