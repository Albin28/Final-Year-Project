from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import sessionmaker, DeclarativeBase
from pathlib import Path
import os

# Keep DB location deterministic regardless of where uvicorn is started.
BASE_DIR = Path(__file__).resolve().parent.parent
DEFAULT_DB_PATH = BASE_DIR / "nexuserp.db"
DB_PATH = Path(os.getenv("NEXUSERP_DB_PATH", str(DEFAULT_DB_PATH))).resolve()

_raw_db_url = os.getenv("DATABASE_URL", "").strip()
if _raw_db_url:
    if _raw_db_url.startswith("postgres://"):
        _raw_db_url = _raw_db_url.replace("postgres://", "postgresql://", 1)
    if _raw_db_url.startswith("postgresql://"):
        try:
            import psycopg  # noqa: F401
            _raw_db_url = _raw_db_url.replace("postgresql://", "postgresql+psycopg://", 1)
        except ImportError:
            pass
    DATABASE_URL = _raw_db_url
    engine = create_engine(DATABASE_URL, pool_pre_ping=True)
else:
    DATABASE_URL = f"sqlite:///{DB_PATH.as_posix()}"
    engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False, "timeout": 30})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    # Import models here so Base has them registered before create_all
    import models  # noqa: F401
    Base.metadata.create_all(bind=engine)
    _ensure_user_role_column()
    _ensure_bill_payment_columns()
    _seed_default_role_users()


def _ensure_user_role_column():
    """Idempotently add Phase 2 role column to existing users table."""
    inspector = inspect(engine)
    if "users" not in inspector.get_table_names():
        return
    existing = {col["name"] for col in inspector.get_columns("users")}
    if "role" not in existing:
        with engine.begin() as conn:
            conn.execute(text("ALTER TABLE users ADD COLUMN role VARCHAR NOT NULL DEFAULT 'admin'"))


def _seed_default_role_users():
    """Ensure default admin, manager, and cashier demo accounts exist."""
    import models
    import utils

    db = SessionLocal()
    try:
        defaults = [
            ("admin", "admin@nexuserp.local", "admin123", "admin"),
            ("manager", "manager@nexuserp.local", "manager123", "manager"),
            ("cashier", "cashier@nexuserp.local", "cashier123", "cashier"),
        ]
        changed = False
        for username, email, password, role in defaults:
            existing = db.query(models.User).filter(models.User.username == username).first()
            if existing is None:
                db.add(models.User(
                    username=username,
                    email=email,
                    hashed_password=utils.get_password_hash(password),
                    role=role,
                ))
                changed = True
            elif username == "admin" and existing.role != "admin":
                existing.role = "admin"
                changed = True
        if changed:
            db.commit()
    finally:
        db.close()


def _ensure_bill_payment_columns():
    """Idempotently add Phase 2 payment columns to existing bills tables."""
    inspector = inspect(engine)
    if "bills" not in inspector.get_table_names():
        return
    existing = {col["name"] for col in inspector.get_columns("bills")}
    migrations = [
        ("payment_method", "VARCHAR NOT NULL DEFAULT 'CASH'"),
        ("payment_status", "VARCHAR NOT NULL DEFAULT 'COMPLETED'"),
        ("payment_reference", "VARCHAR"),
    ]
    with engine.begin() as conn:
        for col_name, col_def in migrations:
            if col_name not in existing:
                conn.execute(text(f"ALTER TABLE bills ADD COLUMN {col_name} {col_def}"))
