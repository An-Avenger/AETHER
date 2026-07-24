from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import select
from sqlalchemy.orm import Session as DbSession
from app.db import get_db
from app.models import User, Session as UserSession
from app.api.deps import current_user
from app.core.config import get_settings
from app.core.security import create_token, hash_password, verify_password, decode_token
router = APIRouter(); settings = get_settings()
class Signup(BaseModel):
    email: EmailStr
    display_name: str = Field(min_length=2, max_length=100, pattern=r"^[\w .'-]+$")
    password: str = Field(min_length=12, max_length=128)
class Credentials(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)
class Refresh(BaseModel): refresh_token: str
class UserOut(BaseModel): id: str; email: EmailStr; display_name: str; role: str; is_active: bool
def public(user: User): return UserOut(id=user.id, email=user.email, display_name=user.display_name, role=user.role, is_active=user.is_active)
def issue_tokens(user: User, db: DbSession):
    access, _, _ = create_token(user.id, "access", timedelta(minutes=settings.access_token_minutes))
    refresh, session_id, expiry = create_token(user.id, "refresh", timedelta(days=settings.refresh_token_days))
    db.add(UserSession(id=session_id, user_id=user.id, expires_at=expiry)); db.commit()
    return {"access_token": access, "refresh_token": refresh, "token_type": "bearer", "user": public(user)}
@router.post("/signup", status_code=201)
def signup(payload: Signup, db: DbSession = Depends(get_db)):
    email = payload.email.lower()
    if db.scalar(select(User).where(User.email == email)): raise HTTPException(409, "Email is already registered")
    user = User(email=email, display_name=payload.display_name.strip(), password_hash=hash_password(payload.password))
    db.add(user); db.commit(); db.refresh(user); return issue_tokens(user, db)
@router.post("/login")
def login(payload: Credentials, db: DbSession = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == payload.email.lower()))
    if not user or not verify_password(payload.password, user.password_hash): raise HTTPException(401, "Invalid email or password")
    if not user.is_active: raise HTTPException(403, "Account is disabled")
    return issue_tokens(user, db)
@router.post("/refresh")
def refresh(payload: Refresh, db: DbSession = Depends(get_db)):
    try: claims = decode_token(payload.refresh_token)
    except Exception: raise HTTPException(401, "Invalid or expired refresh token")
    session = db.get(UserSession, claims.get("jti")); user = db.get(User, claims.get("sub"))
    if claims.get("type") != "refresh" or not session or session.revoked_at or not user or not user.is_active: raise HTTPException(401, "Refresh token revoked")
    session.revoked_at = datetime.now(timezone.utc); db.commit(); return issue_tokens(user, db)
@router.post("/logout", status_code=204)
def logout(payload: Refresh, db: DbSession = Depends(get_db)):
    try: claims = decode_token(payload.refresh_token)
    except Exception: return None
    session = db.get(UserSession, claims.get("jti"))
    if session: session.revoked_at = datetime.now(timezone.utc); db.commit()
@router.get("/me", response_model=UserOut)
def me(user: User = Depends(current_user)): return public(user)
