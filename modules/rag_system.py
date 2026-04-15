import os
import shutil
import glob
import streamlit as st
from langchain_google_genai import GoogleGenerativeAIEmbeddings, ChatGoogleGenerativeAI
from langchain_community.vectorstores import FAISS
from langchain_core.documents import Document
from modules.database_manager import verificar_saldo_creditos, consumir_saldo_creditos, update_trade
from datetime import datetime, timezone

VECTOR_STORE_PATH = "vector_store"
KNOWLEDGE_DIR = "openAPI's"

def get_gemini_api_key():
    """Retorna estritamente a GEMINI_API_KEY do .env para evitar conflitos."""
    api_key = os.getenv("GEMINI_API_KEY")
    if api_key:
        print(f"DEBUG: [rag_system.py] GEMINI_API_KEY configurada: {api_key[:4]}...")
    else:
        # Se não estiver no env, tenta secrets do streamlit como fallback
        try:
            api_key = st.secrets.get("GEMINI_API_KEY")
        except Exception:
            api_key = None
    return api_key

def should_rebuild_index():
    """
    Verifica se o índice precisa ser recriado olhando para o arquivo do índice.
    """
    # Verificamos o arquivo principal do FAISS dentro da pasta
    index_file = os.path.join(VECTOR_STORE_PATH, "index.faiss")
    
    if not os.path.exists(index_file):
        return True
    
    # Data de modificação do índice real
    index_time = os.path.getmtime(index_file)
    
    # Procuramos todos os arquivos de conhecimento
    files = glob.glob(os.path.join(KNOWLEDGE_DIR, "conhecimento_*.txt"))
    
    for file in files:
        # Se o TXT for mais novo que o arquivo de índice, reconstrói
        if os.path.getmtime(file) > index_time:
            return True 
            
    return False

def process_all_knowledge_bases():
    """Lê todos os arquivos conhecimento_*.txt e divide por episódios."""
    files = glob.glob(os.path.join(KNOWLEDGE_DIR, "conhecimento_*.txt"))
    all_documents = []
    
    if not files:
        return []

    delimiter = "📝 ICT 2022 - Episódio"

    for file_path in files:
        try:
            with open(file_path, "r", encoding="utf-8") as f:
                text = f.read()

            parts = text.split(delimiter)
            
            for part in parts:
                part = part.strip()
                if not part:
                    continue
                    
                full_text = f"{delimiter} {part}"
                
                # Extrair título para metadados
                first_newline = part.find("\n")
                episode_title = part[:first_newline].strip() if first_newline != -1 else part[:50]
                
                doc = Document(
                    page_content=full_text,
                    metadata={
                        "episodio": episode_title,
                        "fonte": os.path.basename(file_path)
                    }
                )
                all_documents.append(doc)
        except Exception as e:
            print(f"Erro ao processar {file_path}: {e}")
            
    return all_documents

def get_or_create_vector_store():
    """Inicializa, carrega ou atualiza o banco de vetores FAISS."""
    api_key = get_gemini_api_key()
    if not api_key:
        return None

    # Usando o modelo que o seu teste confirmou que está disponível
    embeddings = GoogleGenerativeAIEmbeddings(
        model="models/gemini-embedding-001", 
        google_api_key=api_key
    )

    # Lógica de Watchdog: Se mudou algo, apaga a pasta antiga para forçar re-indexação
    if should_rebuild_index():
        if os.path.exists(VECTOR_STORE_PATH):
            shutil.rmtree(VECTOR_STORE_PATH)
        
        documents = process_all_knowledge_bases()
        if not documents:
            return None
            
        vector_store = FAISS.from_documents(documents, embeddings)
        vector_store.save_local(VECTOR_STORE_PATH)
        return vector_store

    # Se não precisa rebuildar, apenas carrega
    try:
        return FAISS.load_local(VECTOR_STORE_PATH, embeddings, allow_dangerous_deserialization=True)
    except Exception:
        return None

def recuperar_contexto_rag(query: str, k=3):
    vector_store = get_or_create_vector_store()
    if not vector_store:
        return ""
        
    try:
        docs = vector_store.similarity_search(query, k=k)
        if not docs:
            return ""
        return "\n\n---\n\n".join([doc.page_content for doc in docs])
    except Exception:
        return ""

def check_rag_status():
    return bool(get_gemini_api_key())

def get_mentor_feedback(lesson_text: str, user_id: str, trade_id: str) -> dict:
    """Gera um feedback rápido e objetivo do mentor sobre uma lição registrada."""
    saldo = verificar_saldo_creditos(user_id)
    if saldo <= 0:
        return {"success": False, "message": "Saldo de créditos insuficiente. Recarregue seu plano de mentoria."}

    api_key = get_gemini_api_key()
    if not api_key:
        return {"success": False, "message": "⚠️ Não foi possível obter o feedback. Verifique a configuração da sua API Key."}
        
    system_prompt = (
        "Analise a seguinte lição de um trader. Identifique se é um erro comportamental ou técnico "
        "e sugira uma ação prática para evitar que isso se repita ou para reforçar o aprendizado. "
        "Seja conciso (máximo 3 frases)."
    )
    
    try:
        chat = ChatGoogleGenerativeAI(
            model="gemini-2.5-flash",
            google_api_key=api_key,
            temperature=0.4
        )
        
        prompt = f"{system_prompt}\n\nLição do Trader: {lesson_text}"
        response = chat.invoke(prompt)
        
        consumir_saldo_creditos(user_id)
        update_trade(trade_id, mentor_feedback=response.content, feedback_date=datetime.now(timezone.utc).isoformat())
        
        return {"success": True, "message": response.content}
    except Exception as e:
        return {"success": False, "message": f"Erro ao gerar feedback: {e}"}

def get_period_insights(stats_payload: str, user_id: str) -> dict:
    """Gera insights comportamentais e quantitativos sobre um período de trading."""
    saldo = verificar_saldo_creditos(user_id)
    if saldo <= 0:
        return {"success": False, "message": "Saldo de créditos insuficiente para gerar insights."}

    api_key = get_gemini_api_key()
    if not api_key:
        return {"success": False, "message": "⚠️ API Key não configurada."}
        
    system_prompt = (
        "Você é um mentor quantitativo de trading de alta performance. Analise as estatísticas e tags dos trades do usuário no período fornecido. "
        "Cruze os dados qualitativos (erros, sentimentos) com os quantitativos (MAE, MFE, RR Médio). "
        "Dê um resumo direto e gere insights apontando correlações e vazamentos de performance. "
        "Exemplo de tom e estrutura desejada: 'Nesse período, em todos os seus trades perdedores você marcou o sentimento Medo. "
        "Seus trades vencedores pagaram até 5RR (MFE), mas seu RR Médio de saída foi de apenas 1.5R, mostrando que você está cortando lucros cedo.' "
        "Seja brutalmente honesto, analítico e não use jargões motivacionais."
    )
    
    try:
        chat = ChatGoogleGenerativeAI(
            model="gemini-2.0-flash-lite",
            google_api_key=api_key,
            temperature=0.3
        )
        
        prompt = f"{system_prompt}\n\nEstatísticas do Período:\n{stats_payload}"
        response = chat.invoke(prompt)
        
        consumir_saldo_creditos(user_id)
        
        return {"success": True, "message": response.content}
    except Exception as e:
        return {"success": False, "message": f"Erro ao gerar insights: {e}"}