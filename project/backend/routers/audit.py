"""
routers/audit.py
----------------
Role-exclusive activity audit trail (Admin-only read, internal log_audit helper).
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

import models
from database import get_db
from routers.auth import require_role

router = APIRouter(prefix="/api/audit", tags=["Audit"])


def log_audit(db: Session, user: models.User | None, action: str, details: str = "") -> None:
    """Append an audit log row using the caller's active DB session."""
    entry = models.AuditLog(
        username=user.username if user else "system",
        role=(user.role if user and user.role else "system"),
        action=action,
        details=details[:500] if details else None,
    )
    db.add(entry)


@router.get("/")
def list_audit_logs(
    limit: int = Query(default=100, ge=1, le=500),
    current_user: models.User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    logs = (
        db.query(models.AuditLog)
        .order_by(models.AuditLog.id.desc())
        .limit(limit)
        .all()
    )
    return [
        {
            "id": row.id,
            "username": row.username,
            "role": row.role,
            "action": row.action,
            "details": row.details,
            "created_at": row.created_at,
        }
        for row in logs
    ]
