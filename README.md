# 📈 TT Trading Journal

<div align="center">
  <h3>Ecossistema completo de gestão e mentoria para Traders e Hodlers</h3>
</div>

---

## 1. Visão Geral do Produto
O **TT Trading Journal** é um ecossistema abrangente desenvolvido para traders, investidores de longo prazo (hodlers) e mentores operacionais. A plataforma oferece uma transição fluida e contínua entre dois mundos principais:

* **Modo Trader**: Funciona como um diário operacional de alta precisão focado em gestão de risco, acompanhamento diário das execuções, análise probabilística dos setups e diário de aprendizados (lições do dia).
* **Modo Hodler**: Voltado para gestão de patrimônio e investimentos de longo prazo, com recursos de meta de alocação de ativos e mecanismos dinâmicos de rebalanceamento de carteiras.

A união destes dois módulos em um só ambiente, auxiliada por Inteligência Artificial (**AI Mentor**) e gestão educacional (Módulo de Mentoria), transforma a ferramenta em uma máquina de acompanhamento da evolução profissional e financeira do investidor.

---

## 2. Arquitetura do Sistema
O projeto é estruturado em componentes modulares garantindo facilidade de manutenção e escalabilidade.

### ⚡ Stack Tecnológica
* 🎨 **Frontend**: Streamlit (Interface em Python puro, dashboards dinâmicos e UIs interativas).
* 🗄️ **Backend/Database**: Firebase/Firestore para persistência de dados do usuário e autenticação segura.
* 🤖 **IA Mentor (RAG)**: Arquitetura avançada de Recuperação Aumentada de Geração utilizando **LangChain** e **Google Gemini Embeddings**.
* 💾 **Vector Database**: **FAISS (Facebook AI Similarity Search)** para busca semântica de alta performance.
* ⚡ **Dados de Mercado**: API da KuCoin para cotações de criptoativos em tempo real.

### 📂 Estrutura de Pastas e Módulos
* `modules/rag_system.py`: Núcleo de inteligência que gerencia o ciclo de vida dos vetores.
* `vector_store/`: Diretório de persistência do índice FAISS (gerado dinamicamente).
* `views/`: Telas e componentes visuais (ex: dashboard, mentor, hodler_dashboard).
* `logic/`: Núcleo de regras de negócio (calculadoras, macro_calendar, prices).
* `database/`: Conexão de baixo nível com Firebase e definições de modelos.

---

## 3. Funcionalidades Principais (Módulo Trader)
O centro nervoso focado no operacional de curto prazo e na correta execução com gestão de risco absoluta:

* 💼 **Gestão de Múltiplas Contas**: Alternância dinâmica entre diferentes carteiras (Fondeada, Pessoal, etc).
* 🧮 **Calculadora de Risco (1R)**: Dimensionamento automático do lote baseado no risco estipulado.
* ✅ **Checklist de Probabilidade**: Confluência de regras por estratégia e registro de lições do dia.
* ⚠️ **Sistema de Ações Corretivas**: Sistema disciplinar que impõe travas operacionais ao fugir do plano.
* 📈 **Biblioteca de Conteúdos**: Repositório de resumos, imagens e textos das aulas para consulta.

---

## 4. Funcionalidades Principais (Módulo Hodler)
Ferramental institucional destinado à custódia e visão ampla do capital patrimonial:

* 🎯 **Configuração de Carteira Ideal**: Definição de metas percentuais customizadas ativo por ativo.
* ⚖️ **Dashboard de Rebalanceamento**: Comparação visual da "Exposição Atual" vs "Meta Desejada".
* 📈 **Benchmark BTC**: Gráfico comparativo de desempenho contra o Bitcoin.
* 🔗 **Integração KuCoin**: Preços em tempo real garantindo o reflexo do patrimônio líquido flutuante.

---

## 5. Módulo de Mentoria (Multi-User/Admin)
Plataforma unificada para educadores e alunos:

* 🎓 **Sistema White Label**: Organização de hierarquias em formato Multi-Tenant.
* 🤝 **Histórico Didático**: Compartilhamento de trades reais e setups para fins instrucionais.
* 👁️ **Acesso Direto**: O mentor investiga métricas e gargalos comportamentais diretamente na conta do aluno.

---

## 6. Inteligência Artificial (IA Mentor)
O **IA Mentor** utiliza a arquitetura **RAG (Retrieval-Augmented Generation)** para fornecer respostas baseadas estritamente na metodologia do mentor.

* 🧠 **Base de Conhecimento Dinâmica**: Consome arquivos `.txt` (SMC, ICT e transcrições) e os transforma em biblioteca vetorial.
* 🔄 **Sincronização Ativa (Watchdog)**: Monitora a pasta de conhecimento e re-indexa automaticamente ao detectar mudanças.
* 📍 **Citações de Precisão**: A IA cita expressamente qual "Episódio" ou "Seção" foi consultado.
* 📚 **Escalabilidade**: Suporte para múltiplos arquivos de conhecimento unificados.

> **Nota**: O banco de vetores local (`vector_store/`) é gerado automaticamente na primeira execução a partir dos arquivos de conhecimento disponíveis.

---

## 7. Configuração e Instalação

### ⚙️ Pré-requisitos & Dependências
Instale todas as referências do gerenciador de pacotes:
Bashpip install -r requirements.txt
Obs.: As dependências principais contemplam pacotes como streamlit, pandas, firebase-admin, google-generativeai.
### 🔑 Variáveis de Ambiente (.env)
Crie o arquivo .env localizado na raiz e popule-o com o descritivo de conexões aos ambientes Cloud do Firebase Auth/DB e IA:
envFIREBASE_API_KEY="AIzaSyDT..."
FIREBASE_AUTH_DOMAIN="seu_app.firebaseapp.com"
FIREBASE_PROJECT_ID="projeto-foo"
FIREBASE_STORAGE_BUCKET="bucket.app"
FIREBASE_SENDER_ID="12345..."
FIREBASE_APP_ID="1:..."
GEMINI_API_KEY="AIzaSy..."  # Integração GenAI para o IA Mentor
*Observação de Segurança: Assegure a hospedagem integral e correta do certificado de chaves serviceAccountKey.json fornecida pelo Google Cloud.*
### 🚀 Rodando o Sistema Localmente
Após validar as bibliotecas de ambiente virtual e as variáveis carregadas localmente em sua sessão cmd / powershell:
Bashstreamlit run app.py
A partir desse comando a interface inicializará um localhost via porta web http://localhost:8501.

"Idealizado e desenvolvido por um desenvolvedor e trader"