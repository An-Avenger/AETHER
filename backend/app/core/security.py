from datetime import datetime, timedelta, timezone
from uuid import uuid4
import jwt
from pwdlib import PasswordHash
from app.core.config import get_settings

password_hash = PasswordHash.recommended()
def hash_password(password: str) -> str: return password_hash.hash(password)
def verify_password(password: str, hashed: str) -> bool: return password_hash.verify(password, hashed)
def create_token(subject: str, token_type: str, expires_delta: timedelta) -> tuple[str, str, datetime]:
    settings = get_settings(); expires_at = datetime.now(timezone.utc) + expires_delta; token_id = str(uuid4())
    payload = {"sub": subject, "type": token_type, "jti": token_id, "exp": expires_at, "iat": datetime.now(timezone.utc)}
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm), token_id, expires_at
def decode_token(token: str) -> dict:
    settings = get_settings(); return jwt.decode(token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm])
