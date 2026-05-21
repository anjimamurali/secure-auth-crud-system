from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.task import Task
from app.models.user import User
from app.routers.dependencies import require_admin


router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get("/stats")
def stats(_: User = Depends(require_admin), db: Session = Depends(get_db)) -> dict[str, int]:
    return {
        "users": db.scalar(select(func.count(User.id))) or 0,
        "tasks": db.scalar(select(func.count(Task.id))) or 0,
        "completed_tasks": db.scalar(select(func.count(Task.id)).where(Task.is_completed.is_(True))) or 0,
    }
