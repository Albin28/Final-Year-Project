"""
routers/settings.py
-------------------
Store-wide configuration endpoints (Admin-exclusive Merchant QR upload & read).
"""

import base64
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

import models
from database import get_db
from routers.auth import get_current_user, require_role
from routers.audit import log_audit

router = APIRouter(prefix="/api/settings", tags=["Settings"])

QR_IMAGE_KEY = "merchant_qr_image"
UPI_ID_KEY = "merchant_upi_id"
MAX_QR_BYTES = 512 * 1024  # 500 KB cap for DB storage
ALLOWED_MIME = {"image/png", "image/jpeg", "image/jpg", "image/webp"}


def _get_config(db: Session, key: str) -> str | None:
    row = db.query(models.SystemConfig).filter(models.SystemConfig.key == key).first()
    return row.value if row else None


def _set_config(db: Session, key: str, value: str | None) -> None:
    row = db.query(models.SystemConfig).filter(models.SystemConfig.key == key).first()
    if row is None:
        row = models.SystemConfig(key=key, value=value)
        db.add(row)
    else:
        row.value = value


@router.get("/qr")
def get_qr_settings(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return {
        "qr_image": _get_config(db, QR_IMAGE_KEY),
        "upi_id": _get_config(db, UPI_ID_KEY) or "nexuserp@upi",
    }


@router.put("/qr")
async def upload_qr_settings(
    file: UploadFile | None = File(default=None),
    upi_id: str | None = Form(default=None),
    current_user: models.User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    if file is not None:
        if file.content_type not in ALLOWED_MIME:
            raise HTTPException(status_code=400, detail="QR image must be PNG, JPG, or WebP.")
        raw = await file.read()
        if len(raw) > MAX_QR_BYTES:
            raise HTTPException(status_code=400, detail="QR image exceeds 500 KB limit.")
        encoded = base64.b64encode(raw).decode("ascii")
        data_url = f"data:{file.content_type};base64,{encoded}"
        _set_config(db, QR_IMAGE_KEY, data_url)

    if upi_id is not None and upi_id.strip():
        _set_config(db, UPI_ID_KEY, upi_id.strip())

    log_audit(db, current_user, "STORE_QR_UPDATED", f"UPI ID={upi_id or 'unchanged'}, Image={'uploaded' if file else 'unchanged'}")
    db.commit()
    return {
        "message": "Store QR settings updated.",
        "qr_image": _get_config(db, QR_IMAGE_KEY),
        "upi_id": _get_config(db, UPI_ID_KEY) or "nexuserp@upi",
    }


@router.delete("/qr")
def reset_qr_image(
    current_user: models.User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    _set_config(db, QR_IMAGE_KEY, None)
    log_audit(db, current_user, "STORE_QR_RESET", "Custom QR image removed")
    db.commit()
    return {"message": "Custom QR image removed. POS will use dynamic UPI QR."}
