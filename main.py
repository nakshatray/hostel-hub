from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import models
from database import engine
from routers import auth, public, admin, student

# Create tables (in production, use Alembic migrations)
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Hostel Management System API")
app.add_middleware(
    CORSMiddleware,
  allow_origin_regex=r"http://(localhost|127\.0\.0\.1):\d+",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure CORS so the React frontend can communicate with the backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # For development; restrict in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(public.router)
app.include_router(admin.router)
app.include_router(student.router)

@app.get("/")
def read_root():
    return {"message": "Welcome to the Hostel Management System API", "success": True}

@app.get("/api/health")
def health_check():
    return {"status": "ok", "success": True}
