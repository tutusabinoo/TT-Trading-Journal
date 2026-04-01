import os
import shutil
import glob
from datetime import datetime, timezone
from langchain_google_genai import GoogleGenerativeAIEmbeddings, ChatGoogleGenerativeAI
from langchain_community.vectorstores import FAISS
from langchain_core.documents import Document
from app.core.config import settings
from app.services.firebase_service import verificar_saldo_creditos, consumir_saldo_creditos, update_trade

def should_rebuild_index():
    index_file = os.path.join(settings.VECTOR_STORE_PATH, "index.faiss")
    if not os.path.exists(index_file):
        return True
    
    index_time = os.path.getmtime(index_file)
    files = glob.glob(os.path.join(settings.KNOWLEDGE_DIR, "conhecimento_*.txt"))
    
    for file in files:
        if os.path.getmtime(file) > index_time:
            return True 
    return False

def process_all_knowledge_bases():
    files = glob.glob(os.path.join(settings.KNOWLEDGE_DIR, "conhecimento_*.txt"))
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
                first_newline = part.find("\n")
                episode_title = part[:first_newline].strip() if first_newline != -1 else part[:50]
                doc = Document(
                    page_content=full_text,
                    metadata={"episodio": episode_title, "fonte": os.path.basename(file_path)}
                )
                all_documents.append(doc)
        except Exception as e:
            print(f"Erro ao processar {file_path}: {e}")
    return all_documents

def get_or_create_vector_store():
    api_key = settings.GOOGLE_API_KEY
    if not api_key:
        return None

    embeddings = GoogleGenerativeAIEmbeddings(
        model="models/gemini-embedding-001", 
        google_api_key=api_key
    )

    if should_rebuild_index():
        if os.path.exists(settings.VECTOR_STORE_PATH):
            shutil.rmtree(settings.VECTOR_STORE_PATH)
        
        documents = process_all_knowledge_bases()
        if not documents:
            return None
            
        vector_store = FAISS.from_documents(documents, embeddings)
        vector_store.save_local(settings.VECTOR_STORE_PATH)
        return vector_store

    try:
        return FAISS.load_local(settings.VECTOR_STORE_PATH, embeddings, allow_dangerous_deserialization=True)
    except Exception:
        return None

def recuperar_contexto_rag(query: str, k=3):
    vector_store = get_or_create_vector_store()
    if not vector_store:
        return ""
    try:
        docs = vector_store.similarity_search(query, k=k)
        return "\n\n---\n\n".join([doc.page_content for doc in docs]) if docs else ""
    except Exception:
        return ""

def get_mentor_chat_response(user_query: str, trade_id: str, user_id: str) -> dict:
    """Gera resposta para o chat do mentor usando RAG."""
    saldo = verificar_saldo_creditos(user_id)
    if saldo <= 0:
        return {"success": False, "message": "Saldo de créditos insuficiente."}

    api_key = settings.GOOGLE_API_KEY
    if not api_key:
        return {"success": False, "message": "⚠️ API Key não configurada."}

    # Recuperar contexto relevante do RAG
    contexto = recuperar_contexto_rag(user_query)
    
    system_prompt = (
        "Você é o Mentor IA do TT Trading Journal, especialista em ICT 2022 e disciplina comportamental. "
        "Use o contexto abaixo para fundamentar sua resposta, se relevante. "
        "Seja objetivo e encorajador.\n\n"
        f"Contexto: {contexto}"
    )
    
    try:
        chat = ChatGoogleGenerativeAI(
            model="gemini-2.0-flash", # Consistent with the app's standard
            google_api_key=api_key,
            temperature=0.4
        )
        
        prompt = f"{system_prompt}\n\nUsuário pergunta: {user_query}"
        response = chat.invoke(prompt)
        
        # Opcional: Registrar a resposta aqui ou no endpoint
        # Por enquanto vamos apenas retornar a resposta.
        
        return {"success": True, "message": response.content}
    except Exception as e:
        return {"success": False, "message": f"Erro ao gerar resposta: {e}"}
