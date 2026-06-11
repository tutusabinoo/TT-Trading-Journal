from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.v1.endpoints import mentor
from app.core.config import settings
import os
import ssl

# --- BYPASS SSL PARA AMBIENTE CORPORATIVO (TJPA/Proxy) ---
# Força o bypass de verificação de certificado SSL para evitar erros de 'self-signed certificate'
# comum em ambientes com interceptação de tráfego.
try:
    os.environ['CURL_CA_BUNDLE'] = ''
    os.environ['REQUESTS_CA_BUNDLE'] = ''
    if not os.environ.get('PYTHONHTTPSVERIFY', '') == '1':
        ssl._create_default_https_context = ssl._create_unverified_context
    
    # Suprimir avisos de requisições inseguras
    import urllib3
    urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)
except Exception:
    pass

app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url="/api/v1/openapi.json"
)

# Set all CORS enabled origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173", 
        "http://localhost:5174", 
        "http://127.0.0.1:5173", 
        "http://127.0.0.1:5174", 
        "https://trading-terminal.com.br", 
        "https://www.trading-terminal.com.br", 
        "https://tt-trading-terminal.vercel.app"
    ], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from app.api.v1.endpoints.mentor import router as mentor_router
from app.api.v1.endpoints.dashboard import router as dashboard_router
from app.api.v1.endpoints.trades import router as trades_router
from app.api.v1.endpoints.hodler import router as hodler_router
from app.api.v1.endpoints.reports import router as reports_router
from app.api.v1.endpoints.config import router as config_router
from app.api.v1.endpoints.macro import router as macro_router
from app.api.v1.endpoints.library import router as library_router
from app.api.v1.endpoints.payments import router as payments_router
from app.api.v1.endpoints.integrations import router as integrations_router
# Include Routers
app.include_router(mentor_router, prefix="/api/v1/mentor", tags=["mentor"])
app.include_router(dashboard_router, prefix="/api/v1/dashboard", tags=["dashboard"])
app.include_router(trades_router, prefix="/api/v1/trades", tags=["trades"])
app.include_router(hodler_router, prefix="/api/v1/hodler", tags=["hodler"])
app.include_router(reports_router, prefix="/api/v1/reports", tags=["reports"])
app.include_router(config_router, prefix="/api/v1/config", tags=["config"])
app.include_router(macro_router, prefix="/api/v1/macro", tags=["macro"])
app.include_router(library_router, prefix="/api/v1/library", tags=["library"])
app.include_router(payments_router, prefix="/api/v1/payments", tags=["payments"])
app.include_router(integrations_router, prefix="/api/v1/integrations", tags=["integrations"])



@app.get("/")
def read_root():
    return {"message": "Welcome to TT Trading Journal API", "docs": "/docs"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
