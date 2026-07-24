from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session as DbSession
from app.db import get_db
from app.models import User
from app.core.security import decode_token
bearer = HTTPBearer(auto_error=False)
def current_user(credentials: HTTPAuthorizationCredentials | None = Depends(bearer), db: DbSession = Depends(get_db)) -> User:
    if not credentials: raise HTTPException(401, "Authentication required")
    try: payload = decode_token(credentials.credentials)
    except Exception: raise HTTPException(401, "Invalid or expired access token")
    if payload.get("type") != "access": raise HTTPException(401, "Invalid access token")
    user = db.get(User, payload.get("sub"))
    if not user or not user.is_active: raise HTTPException(401, "Account is unavailable")
    return user
def admin_user(user: User = Depends(current_user)) -> User:
    if user.role != "admin": raise HTTPException(403, "Administrator role required")
    return user
