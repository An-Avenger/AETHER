import json
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import select, func
from sqlalchemy.orm import Session as DbSession
from app.db import get_db
from app.models import Simulation, User
from app.api.deps import current_user
router = APIRouter()
class SimulationInput(BaseModel): name: str = Field(min_length=1, max_length=120); parameters: dict = Field(max_length=64)
def render(item): return {"id": item.id, "name": item.name, "parameters": json.loads(item.parameters), "created_at": item.created_at.isoformat(), "updated_at": item.updated_at.isoformat()}
@router.get("")
def list_simulations(page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100), search: str | None = Query(None, max_length=100), db: DbSession = Depends(get_db), user: User = Depends(current_user)):
    query = select(Simulation).where(Simulation.owner_id == user.id)
    if search: query = query.where(Simulation.name.ilike(f"%{search.strip()}%"))
    total = db.scalar(select(func.count()).select_from(query.subquery())) or 0
    rows = db.scalars(query.order_by(Simulation.updated_at.desc()).offset((page - 1) * page_size).limit(page_size)).all()
    return {"items": [render(row) for row in rows], "page": page, "page_size": page_size, "total": total}
@router.post("", status_code=201)
def create(payload: SimulationInput, db: DbSession = Depends(get_db), user: User = Depends(current_user)):
    item = Simulation(owner_id=user.id, name=payload.name.strip(), parameters=json.dumps(payload.parameters, separators=(",", ":")))
    db.add(item); db.commit(); db.refresh(item); return render(item)
@router.put("/{simulation_id}")
def update(simulation_id: str, payload: SimulationInput, db: DbSession = Depends(get_db), user: User = Depends(current_user)):
    item = db.get(Simulation, simulation_id)
    if not item or item.owner_id != user.id: raise HTTPException(404, "Simulation not found")
    item.name = payload.name.strip(); item.parameters = json.dumps(payload.parameters, separators=(",", ":")); db.commit(); db.refresh(item); return render(item)
@router.delete("/{simulation_id}", status_code=204)
def remove(simulation_id: str, db: DbSession = Depends(get_db), user: User = Depends(current_user)):
    item = db.get(Simulation, simulation_id)
    if not item or item.owner_id != user.id: raise HTTPException(404, "Simulation not found")
    db.delete(item); db.commit()
