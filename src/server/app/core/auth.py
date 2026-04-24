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
        # Added clock_skew_seconds=60 to handle local machine time differences (max allowed by SDK)
        return auth.verify_id_token(token, clock_skew_seconds=60)
    except Exception as e:
        error_msg = str(e)
        logging.error(f"Error verifying Firebase token: {error_msg}")
        
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid authentication credentials: {error_msg}",
            headers={"WWW-Authenticate": "Bearer"},
        )
