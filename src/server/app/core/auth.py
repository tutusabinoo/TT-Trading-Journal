from fastapi import Depends, HTTPException, status
from typing import Optional
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from firebase_admin import auth
import logging

import time

security = HTTPBearer()
security_optional = HTTPBearer(auto_error=False)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    try:
        # Verify the ID token sent from the client
        # Added clock_skew_seconds=60 to handle local machine time differences
        # Added bypass for SSL errors in corporate environments
        import ssl
        import os
        try:
            if not os.environ.get('PYTHONHTTPSVERIFY', '') == '1':
                ssl._create_default_https_context = ssl._create_unverified_context
        except: pass
        
        return auth.verify_id_token(token, clock_skew_seconds=60)
    except Exception as e:
        error_msg = str(e)
        
        # Lógica para contornar relógio atrasado sem permissão de admin
        if "Token used too early" in error_msg:
            import re
            import asyncio
            logging.warning(f"Relógio dessincronizado detectado: {error_msg}. Tentando compensar...")
            
            # Tenta extrair os timestamps: "Token used too early, 1778071990 < 1778072055"
            match = re.search(r"(\d+)\s*<\s*(\d+)", error_msg)
            if match:
                try:
                    now = int(match.group(1))
                    iat = int(match.group(2))
                    # Precisamos que a diferença seja <= 60. 
                    # Se a diferença é 75, precisamos esperar 15 segundos + 1 de margem.
                    wait_time = (iat - now) - 55 
                    
                    if 0 < wait_time < 30: # Só espera se for um tempo razoável (até 30s)
                        await asyncio.sleep(wait_time)
                        try:
                            return auth.verify_id_token(token, clock_skew_seconds=60)
                        except Exception as e2:
                            error_msg = str(e2)
                except:
                    pass

        logging.error(f"Error verifying Firebase token: {error_msg}")
        detail = f"Invalid authentication credentials: {error_msg}"
        if "Token used too early" in error_msg:
            detail += ". DICA: Seu relógio está muito atrasado (> 60s). Como você não tem admin, o servidor tentou esperar alguns segundos, mas ainda falhou. Tente atualizar a página em 10 segundos."
            
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=detail,
            headers={"WWW-Authenticate": "Bearer"},
        )

async def get_current_user_optional(credentials: Optional[HTTPAuthorizationCredentials] = Depends(security_optional)):
    if not credentials:
        return None
    try:
        token = credentials.credentials
        import ssl
        import os
        try:
            if not os.environ.get('PYTHONHTTPSVERIFY', '') == '1':
                ssl._create_default_https_context = ssl._create_unverified_context
        except: pass
        return auth.verify_id_token(token, clock_skew_seconds=60)
    except:
        return None
