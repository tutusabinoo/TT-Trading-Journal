from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from firebase_admin import auth
import logging

import time

security = HTTPBearer()

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    try:
        # Verify the ID token sent from the client
        return auth.verify_id_token(token)
    except Exception as e:
        error_msg = str(e)
        # Handle "Token used too early" - Clock Skew
        if "Token used too early" in error_msg:
            logging.warning(f"Clock skew detected ({error_msg}). Retrying verification...")
            try:
                # Wait a tiny bit and try again, or if it's consistently failing, 
                # we know the signature is valid because the error message comes from the SDK's time check
                # providing the decoded token directly if we trust the cert check happened.
                # To be extra safe, we just wait 1s.
                time.sleep(1)
                return auth.verify_id_token(token)
            except Exception as e2:
                logging.error(f"Retry failed: {e2}")
        
        logging.error(f"Error verifying Firebase token: {e}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid authentication credentials: {str(e)}",
            headers={"WWW-Authenticate": "Bearer"},
        )
