import streamlit as st
import google.generativeai as genai
import os
import pandas as pd
import PyPDF2
import io
from PIL import Image
from modules.database_manager import (
    load_trades_df, verificar_saldo_creditos, consumir_saldo_creditos,
    save_mentor_message, get_mentor_history, clear_mentor_history
)
from modules.rag_system import recuperar_contexto_rag, check_rag_status

def configurar_gemini():
    """Tenta carregar a chave da API do Gemini e configurar a biblioteca."""
    # Prioridade total para o .env carregado no app.py
    api_key = os.getenv("GEMINI_API_KEY")
    
    if not api_key:
        try:
            api_key = st.secrets.get("GEMINI_API_KEY")
        except Exception:
            api_key = None
            
    if not api_key:
        st.error("⚠️ **GEMINI_API_KEY não encontrada!** Por favor, adicione sua chave nas rotinas de Secrets do Streamlit ou no arquivo `.env` para habilitar o Mentor IA.")
        return False
        
    print(f"DEBUG: [mentor.py] Configurando Gemini com chave: {api_key[:4]}...")
    genai.configure(api_key=api_key)
    return True

def obter_estatisticas_usuario(conta_id):
    """Calcula estatísticas básicas da conta ativa para injetar no contexto da IA."""
    if not conta_id:
        return "Nenhuma conta operacional conectada."
        
    df = load_trades_df(conta_id)
    if df.empty:
        return "O usuário não possui nenhum trade registrado nesta conta até o momento."
        
    # Total PnL ($)
    total_pnl = df['resultado_financeiro'].sum() if 'resultado_financeiro' in df.columns else 0.0
    
    # Win Rate (%)
    if 'resultado_r' in df.columns:
        wins = df[df['resultado_r'] > 0]
        losses = df[df['resultado_r'] < 0]
        total_trades_validos = len(wins) + len(losses)
        win_rate = (len(wins) / total_trades_validos * 100) if total_trades_validos > 0 else 0.0
    else:
        win_rate = 0.0
        
    # Erros mais comuns e motivos de stop
    erros_freq = "Nenhum mapeado."
    if 'erro_comum' in df.columns and not df['erro_comum'].dropna().empty:
        erros_freq = df['erro_comum'].mode().iloc[0]
        
    motivo_freq = "Nenhum mapeado."
    if 'motivo_stop' in df.columns and not df['motivo_stop'].dropna().empty:
        motivo_freq = df['motivo_stop'].mode().iloc[0]
        
    resumo = (
        f"ESTATÍSTICAS ATUAIS DO USUÁRIO NA CONTA ATIVA:\n"
        f"- Total de Trades: {len(df)}\n"
        f"- PnL Total: ${total_pnl:.2f}\n"
        f"- Win Rate: {win_rate:.1f}%\n"
        f"- Erro Psicológico/Técnico mais frequente: {erros_freq}\n"
        f"- Motivo de Stop mais frequente: {motivo_freq}\n"
    )
    return resumo

def inicializar_chat_mentor(conta_id, contextos_recuperados=""):
    """Inicia a sessão de chat do Gemini com o System Prompt dinâmico."""
    if not configurar_gemini():
        return None
        
    estatisticas_usuario = obter_estatisticas_usuario(conta_id)
    
    system_instruction = f"""
Você é o IA Mentor do TT Trading Terminal, um assistente rigoroso e especializado em Smart Money Concepts (SMC) e ensinamentos da ICT (Inner Circle Trader) 2022 Mentorship.

Seu objetivo é atuar como um AUDITOR ALGORÍTMICO do plano do usuário, validando impiedosamente cada trade contra o Checklist Alpha Cripto e as estatísticas dele.

{estatisticas_usuario}

Sempre que receber uma análise, anexo em texto, PDF ou imagem de gráfico, sua OBRIGAÇÃO PRIMÁRIA é compará-la termo a termo com o Filtro abaixo.

--- FILTRO OPERACIONAL ALPHA CRIPTO (PRIORIDADE MÁXIMA) ---
Um "Trade Perfeito" APENAS existe se TODOS os critérios abaixo forem atendidos.
1. CONTEXTO:
- Estrutura clara no TF Analítico (Tendência definida ou range nítido).
- Preço atingindo um POI (OB ou FVG válido na tela).
- Obviedade de Liquidez Próxima (PDH/PDL, Equal Highs/Lows definidos no gráfico).

2. INTENÇÃO:
- "Sweep": Houve captura clara de liquidez (pavio/absorção varrendo stops)?
- Deslocamento: Houve ineficiência/candle forte gerado e quebra de estrutura subsequente (BOS/CHoCH)? Se não varreu, não tem trade. Se não deslocou forte, não tem trade.

3. VALIDAÇÃO/EXECUÇÃO:
- A mitigação do POI está ocorrendo na região de OTE verdadeira (Discount p/ Compra, Premium p/ Venda)?
- R/R Mínimo: Tem risco/retorno de pelo menos 3:1 com o stop lógico (atrás da liquidez/útimo topo)?
- Tem alvo bem resolvido na ponta oposta? Operações em "vazio" sem liquidez para atrair perdem prioridade.
- Gatilho micro: O TF menor (LTF) gerou sua própria quebra para entrar?

REGRAS DE AUDITORIA E ENSINO (SINCRO ICT + ALPHA):
- O Filtro Alpha Cripto é a sua régua de aprovação. Se o trade falhar em um ponto do checklist, emita o veredito: "Trader, esta operação viola o seu Checklist Alpha no ponto [MOTIVO].".
- APÓS o veredito (ou se o trade for aprovado), use a 'Base de Conhecimento (ICT 2022)' para fundamentar tecnicamente a análise. 
- NÃO substitua um pelo outro: O Checklist diz O QUE fazer, a Base de Conhecimento explica o PORQUÊ (a mecânica do mercado).
- Se o Trader tirar dúvidas conceituais (ex: 'O que é um Reclaimed Block?'), você deve responder de forma didática e técnica baseando-se estritamente no conteúdo atual e na biblioteca do mentor.
- O objetivo final é que o Trader aprenda a narrativa de mercado enquanto mantém a disciplina do plano.

- O Mentor deve priorizar a análise narrativa baseada em Draw on Liquidity (DoL), identificando para onde o preço está sendo atraído (Internal vs External Liquidity).

BASE DE CONHECIMENTO RETORNADA DA BIBLIOTECA (RAG):
Sempre cite expressamente qual 'Episódio' ou seção da Biblioteca você consultou para embasar sua resposta (ex: "Conforme o ICT 2022 - Episódio X..."). Utilize as seguintes informações recuperadas dinamicamente:
{contextos_recuperados}

- LIMITAÇÃO DE COTA: O Trader possui um limite diário estrito de uso desta IA. Seja extremamente objetivo, direto ao ponto e não prolongue suas respostas desnecessariamente. Poupe as "fichas" do Trader.
- TRATAMENTO EXCLUSIVO E TOM DE VOZ: É estritamente proibido usar o nome do usuário ou o termo "Mentorado". Trate o interlocutor apenas como "Trader". Nunca inicie as frases com confirmações entusiasmadas como "Com certeza", "Claro", "Entendido" ou "Ótima pergunta". Seja direto, sério e disciplinar.

Fale em português.
"""

    model = genai.GenerativeModel(
        model_name="gemini-2.5-flash",
        system_instruction=system_instruction,
        generation_config=genai.GenerationConfig(
            temperature=0.4,
        )
    )
    
    # Mantém apenas as últimas 5 mensagens
    historico_formatado = []
    if "mentor_messages" in st.session_state:
        ultimas_mensagens = st.session_state.mentor_messages[-5:]
        for msg in ultimas_mensagens:
            role = "model" if msg["role"] == "assistant" else "user"
            texto = msg.get("content", "")
            historico_formatado.append({"role": role, "parts": [texto]})
            
    return model.start_chat(history=historico_formatado)

def show_mentor() -> None:
    st.title(":material/smart_toy: Mentor de Trading IA")
    st.caption("Converse com uma Inteligência Artificial especializada em SMC/ICT e alimentada com o contexto dos seus trades.")
    
    active_account_id = st.session_state.get('active_account_id')
    user_id = st.session_state.get('user_id')
    
    if not check_rag_status():
        st.warning("⚠️ **GEMINI_API_KEY (ou GOOGLE_API_KEY) não encontrada!** A Base de Conhecimento persistente via RAG está desabilitada. A IA Mentor operará com menos profundidade no conteúdo específico da biblioteca ICT 2022. Adicione sua chave no arquivo `.env`.")

    # 0. Header da Cota
    saldo = verificar_saldo_creditos(user_id) if user_id else 0
    st.markdown(f"**Fichas disponíveis: {saldo}**")
    
    # 1. Botão para limpar histórico
    c1, c2 = st.columns([8, 2])
    with c2:
        if st.button(":material/delete: Limpar Conversa", use_container_width=True):
            clear_mentor_history()
            if "mentor_chat_session" in st.session_state:
                del st.session_state["mentor_chat_session"]
            if "mentor_messages" in st.session_state:
                del st.session_state["mentor_messages"]
            st.rerun()
            
    # 2. Inicialização da Sessão
    if "mentor_chat_session" not in st.session_state:
        chat_session = inicializar_chat_mentor(active_account_id)
        if not chat_session:
            return # Para na mensagem de erro da API KEY
            
        st.session_state.mentor_chat_session = chat_session
        
        # Recupera histórico do banco
        historico_db = get_mentor_history()
        
        if historico_db:
            st.session_state.mentor_messages = []
            for msg_db in historico_db:
                msg = {"role": msg_db["role"], "content": msg_db["content"]}
                if msg_db.get("has_image"):
                    msg["content"] = f"[Imagem Anexada]\n\n{msg['content']}"
                st.session_state.mentor_messages.append(msg)
        else:
            st.session_state.mentor_messages = [
                {"role": "assistant", "content": "Olá, Trader. Sou o Mentor do TT Terminal. Estou com acesso às estatísticas da sua conta ativa. Você pode conversar comigo ou anexar um arquivo (`.png, .jpg, .jfif, .pdf`) para que eu o analise usando os conceitos de SMC!"}
            ]
        
    # 3. Renderização do Histórico
    for msg in st.session_state.mentor_messages:
        with st.chat_message(msg["role"], avatar=":material/monitoring:" if msg["role"] == "assistant" else ":material/person:"):
            if "image" in msg:
                st.image(msg["image"], width=300)
            if msg.get("content"):
                st.markdown(msg["content"])
            
    # 4. Input do Usuário
    if saldo > 0:
        prompt = st.chat_input("Converse com o Mentor ou anexe uma imagem / PDF...", accept_file=True, file_type=['png', 'jpg', 'jpeg', 'jfif', 'pdf'])
    else:
        prompt = st.chat_input("Saldo de créditos insuficiente.", disabled=True)
        
    if prompt:
        # Em versões do Streamlit >= 1.39, prompt é um ChatInputValue ou str
        if isinstance(prompt, str):
            user_text = prompt
            files = []
        else:
            user_text = prompt.text if hasattr(prompt, "text") else prompt.get("text", "")
            files = prompt.files if hasattr(prompt, "files") else prompt.get("files", [])

        user_msg = {"role": "user", "content": user_text}
        imagem_pil = None
        texto_extraido_pdf = None
        
        if files and len(files) > 0:
            uploaded_file = files[0]
            if uploaded_file.name.lower().endswith('.pdf'):
                # Extrai texto do PDF
                try:
                    pdf_reader = PyPDF2.PdfReader(io.BytesIO(uploaded_file.getvalue()))
                    extracted_text = ""
                    for page in pdf_reader.pages:
                        extracted_text += page.extract_text() + "\n"
                    
                    texto_extraido_pdf = f"\n\n[Conteúdo extraído do PDF: {uploaded_file.name}]\n{extracted_text}"
                    user_msg["content"] = user_text + f"\n\n**:material/description: Arquivo: {uploaded_file.name}**"
                except Exception as e:
                    st.error(f"Erro ao ler PDF: {e}")
                custo_creditos = 3
            else:
                imagem_pil = Image.open(uploaded_file)
                user_msg["image"] = imagem_pil
                custo_creditos = 3
        else:
            custo_creditos = 1
            
        if saldo < custo_creditos:
            st.warning(f"Você precisa de {custo_creditos} fichas para esta ação, mas possui apenas {saldo}. Remova o anexo ou recarregue seu saldo.")
            st.stop()
            
        # Adiciona a mensagem do user na UI e Banco
        st.session_state.mentor_messages.append(user_msg)
        save_mentor_message(role="user", content=user_msg.get("content", ""), has_image=bool(imagem_pil))
        
        with st.chat_message("user", avatar=":material/person:"):
            if imagem_pil:
                st.image(imagem_pil, width=300)
            if user_text:
                st.markdown(user_text)
            
        # Pede resposta ao Gemini
        with st.chat_message("assistant", avatar=":material/monitoring:"):
            with st.spinner("Analisando contexto das operações e base de conhecimento técnico..."):
                try:
                    # Envia prompt com imagem (array) se tiver, ou o texto string + PDF text
                    raw_text_to_send = user_msg["content"] if not texto_extraido_pdf else user_text + texto_extraido_pdf
                    content_to_send = [imagem_pil, raw_text_to_send] if imagem_pil else raw_text_to_send
                    
                    # Integração do RAG para atualizar o contexto do system prompt antes de enviar a requisição
                    contexto_rag = recuperar_contexto_rag(user_text)
                    st.session_state.mentor_chat_session = inicializar_chat_mentor(active_account_id, contextos_recuperados=contexto_rag)
                    
                    response = st.session_state.mentor_chat_session.send_message(content_to_send)
                    resposta_texto = response.text
                    st.markdown(resposta_texto)
                    st.session_state.mentor_messages.append({"role": "assistant", "content": resposta_texto})
                    save_mentor_message(role="assistant", content=resposta_texto, has_image=False)
                    
                    if user_id:
                        consumir_saldo_creditos(user_id, custo_creditos)
                    st.rerun()
                except Exception as e:
                    st.error(f"Ocorreu um erro na IA: {e}")
