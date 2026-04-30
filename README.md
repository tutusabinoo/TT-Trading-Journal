# 📈 TT Trading Terminal

<div align="center">
  <h3>Ecossistema Profissional de Gestão e Mentoria para Traders e Hodlers</h3>
  <p>Arquitetura Moderna: React + FastAPI + Docker</p>
</div>

---

## 1. Visão Geral
O **TT Trading Terminal** é a evolução da plataforma de trading journal, agora reconstruída com tecnologias de ponta para oferecer performance, escalabilidade e uma experiência de usuário de nível institucional.

*   **Modo Trader**: Diário operacional de alta precisão com foco em gestão de risco e disciplina.
*   **Modo Hodler**: Gestão patrimonial com rebalanceamento dinâmico de carteira.
*   **IA Mentor**: Tutor inteligente treinado na metodologia do seu mentor via RAG.

---

## 2. Arquitetura do Sistema

O sistema foi migrado de um monolito Streamlit para uma arquitetura desacoplada:

### ⚡ Stack Tecnológica
*   🎨 **Frontend**: React 18 + Vite + Tailwind CSS (Interface moderna, responsiva e de alta fidelidade).
*   ⚡ **Backend**: FastAPI (Python 3.11) - API de alta performance e baixa latência.
*   🤖 **IA Mentor (RAG)**: LangChain + Google Gemini Embeddings + FAISS.
*   🗄️ **Banco de Dados**: Firebase Firestore (Persistência) e Firebase Auth (Segurança).
*   🐳 **Infraestrutura**: Docker & Docker Compose para orquestração de containers.

### 📂 Estrutura do Repositório
*   `src/client/`: Aplicação frontend React.
*   `src/server/`: API backend FastAPI.
*   `openAPI's/`: Base de conhecimento para o IA Mentor.
*   `legacy/`: Arquivo histórico do sistema antigo (Streamlit).
*   `docker-compose.yml`: Orquestração completa do ambiente.
*   `deploy.sh`: Script automatizado para deploy em produção (DigitalOcean).

---

## 3. Como Rodar o Projeto

### 🐳 Via Docker (Recomendado)
Certifique-se de ter o Docker e Docker Compose instalados.

1.  Configure as variáveis de ambiente no arquivo `.env` na raiz.
2.  Coloque o seu `serviceAccountKey.json` em `src/server/`.
3.  Execute o comando:
    ```bash
    docker-compose up --build
    ```
4.  Acesse o frontend em `http://localhost` e o backend em `http://localhost:8000`.

### 🛠️ Desenvolvimento Local

**Backend:**
```bash
cd src/server
python -m venv .venv
source .venv/bin/activate  # ou .venv\Scripts\activate no Windows
pip install -r requirements.txt
uvicorn app.main:app --reload
```

**Frontend:**
```bash
cd src/client
npm install
npm run dev
```

---

## 4. Deploy em Produção (DigitalOcean)

Para realizar o deploy automático, utilize o script fornecido:
```bash
chmod +x deploy.sh
./deploy.sh
```

---

## 5. Histórico e Legado
O código original em Streamlit foi movido para a pasta `/legacy`. Ele serve como referência para a lógica de negócio original, mas não é mais utilizado na execução principal do sistema.

---
*"Disciplina, Dados e Mentoria — O terminal definitivo para dominar o mercado."*