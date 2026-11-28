from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from backend.app.core.config import settings
from backend.app.core.exceptions import AppException
from backend.app.routes import auth, subjects, topics, learntrack, storage, code_runner, ai_interview

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    docs_url=f"{settings.API_V1_PREFIX}/docs",
    openapi_url=f"{settings.API_V1_PREFIX}/openapi.json"
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global Custom Exception Handler
@app.exception_handler(AppException)
async def app_exception_handler(request: Request, exc: AppException):
    return JSONResponse(
        status_code=exc.status_code,
        content=exc.detail
    )

# Include API Routers under /api/v1
api_prefix = settings.API_V1_PREFIX
app.include_router(auth.router, prefix=api_prefix)
app.include_router(subjects.router, prefix=api_prefix)
app.include_router(topics.router, prefix=api_prefix)
app.include_router(learntrack.router, prefix=api_prefix)
app.include_router(storage.router, prefix=api_prefix)
app.include_router(code_runner.router, prefix=api_prefix)
app.include_router(ai_interview.router, prefix=api_prefix)

@app.get("/")
async def root():
    return {
        "success": True,
        "message": "Classico & LearnTrack AI Backend API is running.",
        "version": settings.VERSION,
        "docs": f"{settings.API_V1_PREFIX}/docs"
    }

@app.get("/health")
@app.get(f"{settings.API_V1_PREFIX}/health")
async def health_check():
    return {"status": "ok", "environment": settings.ENVIRONMENT}
