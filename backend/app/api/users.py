from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session as DbSession
from app.api.auth import public
from app.api.deps import admin_user, current_user
from app.db import get_db
from app.models import User

router = APIRouter()
class ProfileUpdate(BaseModel): display_name: str = Field(min_length=2, max_length=100, pattern=r"^[\w .'-]+$")
class AccountStatus(BaseModel): is_active: bool
@router.patch("/me")
def update_me(payload: ProfileUpdate, db: DbSession = Depends(get_db), user: User = Depends(current_user)):
    user.display_name = payload.display_name.strip(); db.commit(); db.refresh(user); return public(user)
@router.get("")
def list_users(page: int = Query(1, ge=1), page_size: int = Query(25, ge=1, le=100), search: str | None = Query(None, max_length=100), db: DbSession = Depends(get_db), _: User = Depends(admin_user)):
    query = select(User)
    if search: query = query.where(User.email.ilike(f"%{search.strip()}%"))
    total = db.scalar(select(func.count()).select_from(query.subquery())) or 0
    users = db.scalars(query.order_by(User.created_at.desc()).offset((page - 1) * page_size).limit(page_size)).all()
    return {"items": [public(user) for user in users], "page": page, "page_size": page_size, "total": total}
@router.patch("/{user_id}/status")
def set_status(user_id: str, payload: AccountStatus, db: DbSession = Depends(get_db), administrator: User = Depends(admin_user)):
    user = db.get(User, user_id)
    if not user: raise HTTPException(404, "User not found")
    if user.id == administrator.id and not payload.is_active: raise HTTPException(400, "Administrators cannot disable their own account")
    user.is_active = payload.is_active; db.commit(); db.refresh(user); return public(user)
