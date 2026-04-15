import google.generativeai as genai
import os
from dotenv import load_dotenv

# Carrega as variáveis do seu arquivo .env
load_dotenv()

# Configura a chave de API
genai.configure(api_key=os.getenv("GOOGLE_API_KEY")) # ou o nome exato da sua variável

print("Modelos disponíveis para geração de conteúdo:")
for m in genai.list_models():
    if 'generateContent' in m.supported_generation_methods:
        print(m.name)