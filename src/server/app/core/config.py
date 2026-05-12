import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    PROJECT_NAME: str = "TT Trading Journal API"
    
    # Firebase Admin SDK
    FIREBASE_SERVICE_ACCOUNT_PATH: str = os.getenv("FIREBASE_SERVICE_ACCOUNT_PATH", "serviceAccountKey.json")
    
    # Pyrebase (Client SDK)
    FIREBASE_API_KEY: str = os.getenv("FIREBASE_WEB_API_KEY") or os.getenv("FIREBASE_API_KEY")
    FIREBASE_AUTH_DOMAIN: str = os.getenv("FIREBASE_AUTH_DOMAIN")
    FIREBASE_PROJECT_ID: str = os.getenv("FIREBASE_PROJECT_ID")
    FIREBASE_STORAGE_BUCKET: str = os.getenv("FIREBASE_STORAGE_BUCKET")
    FIREBASE_SENDER_ID: str = os.getenv("FIREBASE_SENDER_ID")
    FIREBASE_APP_ID: str = os.getenv("FIREBASE_APP_ID")
    
    # Google AI (Gemini)
    GOOGLE_API_KEY: str = os.getenv("GOOGLE_API_KEY") or os.getenv("GEMINI_API_KEY")
    
    # Vector Store
    VECTOR_STORE_PATH: str = "vector_store"
    KNOWLEDGE_DIR: str = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))), "openAPI's")

    # Asaas
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "production").lower()
    
    @property
    def ASAAS_API_KEY(self) -> str:
        if self.ENVIRONMENT == "sandbox":
            return os.getenv("ASAAS_API_KEY_SANDBOX")
        return os.getenv("ASAAS_API_KEY_PROD")

    @property
    def ASAAS_URL(self) -> str:
        if self.ENVIRONMENT == "sandbox":
            return "https://sandbox.asaas.com/api/v3"
        return "https://www.asaas.com/api/v3"

settings = Settings()

# Diagnóstico de Inicialização
if not settings.FIREBASE_API_KEY:
    print("CRITICAL: FIREBASE_API_KEY (ou FIREBASE_WEB_API_KEY) não encontrada no ambiente!")
else:
    # Print parcial para segurança
    key_prefix = str(settings.FIREBASE_API_KEY)[:6]
    print(f"INFO: Firebase API Key carregada (Início: {key_prefix}...)")
