import os
import shutil
import glob
from datetime import datetime, timezone
from langchain_google_genai import GoogleGenerativeAIEmbeddings, ChatGoogleGenerativeAI
from langchain_community.vectorstores import FAISS
from langchain_core.documents import Document
from app.core.config import settings
import pandas as pd
from app.services.firebase_service import get_credit_balance, consume_credits, update_trade, get_trades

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
    saldo = get_credit_balance(user_id)
    if saldo <= 0:
        return {"success": False, "message": "Saldo de créditos insuficiente."}

    api_key = settings.GOOGLE_API_KEY
    if not api_key:
        return {"success": False, "message": "⚠️ API Key não configurada."}

    # Recuperar contexto relevante do RAG
    contexto = recuperar_contexto_rag(user_query)
    
    # --- Contexto do Usuário (Histórico) ---
    trades = get_trades(user_id)
    resumo_historico = "Nenhum trade registrado ainda."
    if trades:
        # Pega as últimas 5 lições aprendidas e performance geral
        df = pd.DataFrame(trades)
        wr = (df["resultado_r"] > 0).mean() * 100 if not df.empty else 0
        total_r = df["resultado_r"].sum() if not df.empty else 0
        
        licoes = [t.get("licao_do_dia") for t in trades if t.get("licao_do_dia")]
        ultimas_licoes = "\n".join(licoes[:5]) if licoes else "Nenhuma lição anotada."
        
        resumo_historico = (
            f"Performance Geral: Win Rate {wr:.1f}%, Total Acumulado {total_r:.1f}R.\n"
            f"Últimas Lições Aprendidas:\n{ultimas_licoes}"
        )

    system_prompt = (
        "Você é o Mentor IA do TT Trading Journal, especialista em ICT 2022 e disciplina comportamental. "
        "Use o contexto de conhecimento técnico (RAG) e o histórico do usuário abaixo para fundamentar sua resposta. "
        "Seja objetivo, encorajador e cite lições passadas do usuário se forem relevantes para a dúvida atual.\n\n"
        f"--- CONHECIMENTO TÉCNICO (RAG) ---\n{contexto}\n\n"
        f"--- HISTÓRICO DO USUÁRIO ---\n{resumo_historico}"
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

def get_mentor_feedback(lesson_text: str, user_id: str, trade_id: str) -> dict:
    """Gera um feedback rápido e objetivo do mentor sobre uma lição registrada."""
    saldo = get_credit_balance(user_id)
    if saldo <= 0:
        return {"success": False, "message": "Saldo de créditos insuficiente. Recarregue seu plano de mentoria."}

    api_key = settings.GOOGLE_API_KEY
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
        
        consume_credits(user_id)
        update_trade(user_id, trade_id, mentor_suggestion=response.content, feedback_date=datetime.now(timezone.utc).isoformat())
        
        return {"success": True, "message": response.content}
    except Exception as e:
        return {"success": False, "message": f"Erro ao gerar feedback: {e}"}

def get_period_insights(stats_payload: str, user_id: str) -> dict:
    """Gera insights comportamentais e quantitativos sobre um período de trading."""
    saldo = get_credit_balance(user_id)
    if saldo <= 0:
        return {"success": False, "message": "Saldo de créditos insuficiente para gerar insights."}

    api_key = settings.GOOGLE_API_KEY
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
            model="gemini-2.5-flash",
            google_api_key=api_key,
            temperature=0.3
        )
        
        prompt = f"{system_prompt}\n\nEstatísticas do Período:\n{stats_payload}"
        response = chat.invoke(prompt)
        
        consume_credits(user_id)
        
        return {"success": True, "message": response.content}
    except Exception as e:
        return {"success": False, "message": f"Erro ao gerar insights: {e}"}
