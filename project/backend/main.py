import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import inventory, pos, auth, forecasting, settings, audit
from routers import purchase_orders
from database import init_db

# Initialize the local SQLite database on startup.
init_db()

app = FastAPI(
    title="NexusERP API",
    description="Backend API for AI-Based Inventory & Sales Forecasting System",
    version="0.1.0"
)

# CORS configuration to allow local and deployed frontends to connect
origins = [
    "http://localhost",
    "https://localhost",
    "capacitor://localhost",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
]
_extra_origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "").split(",") if o.strip()]
origins.extend(_extra_origins)

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(auth.router)
app.include_router(inventory.router)
app.include_router(pos.router)
app.include_router(forecasting.router)
app.include_router(purchase_orders.router)
app.include_router(settings.router)
app.include_router(audit.router)


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "NexusERP API"}

# APScheduler lifecycle
@app.on_event("startup")
def on_startup():
    from scheduler import start_scheduler
    start_scheduler()

@app.on_event("shutdown")
def on_shutdown():
    from scheduler import stop_scheduler
    stop_scheduler()

@app.get("/")
def read_root():
    return {"message": "Welcome to the NexusERP Backend API"}

