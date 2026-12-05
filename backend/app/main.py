"""FastAPI Application Entrypoint for ScamSense AI."""

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes_analysis import router as analysis_router
from app.api.routes_assistant import router as assistant_router
from app.api.routes_system import router as system_router
from app.core.config import get_settings
from app.database.session import init_db


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


def create_app() -> FastAPI:
    settings = get_settings()

    app = FastAPI(
        title="ScamSense AI API",
        description=(
            "Multilingual Fraud Intelligence & Interactive Voice-Based Safety Assistant. "
            "Detects fraud categories, decodes psychological manipulation tactics, and provides "
            "localized safety guidance in English, Kannada, and Hindi."
        ),
        version="1.0.0",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.exception_handler(Exception)
    async def safe_global_exception_handler(_request: Request, _exc: Exception) -> JSONResponse:
        # Never expose internal stack traces or sensitive user inputs in error responses
        return JSONResponse(
            status_code=500,
            content={"detail": "An unexpected internal error occurred while processing your request."},
        )

    app.include_router(system_router)
    app.include_router(analysis_router)
    app.include_router(assistant_router)

    @app.get("/")
    def root() -> dict:
        return {
            "service": "ScamSense AI",
            "tagline": "Detect. Understand. Protect.",
            "docs_url": "/docs",
            "health_url": "/api/health",
        }

    return app


app = create_app()

