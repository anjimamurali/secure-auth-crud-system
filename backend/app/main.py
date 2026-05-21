from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import select

from app.core.config import get_settings
from app.core.database import Base, SessionLocal, engine
from app.core.security import hash_password
from app.models import task, user  # noqa: F401
from app.models.user import User, UserRole
from app.routers import admin, auth, tasks


settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    description="Scalable REST API with JWT authentication and role-based access control.",
    openapi_url=f"{settings.api_v1_prefix}/openapi.json",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup() -> None:
    Base.metadata.create_all(bind=engine)
    seed_first_admin()


def seed_first_admin() -> None:
    if not settings.first_admin_email or not settings.first_admin_password:
        return

    with SessionLocal() as db:
        existing_admin = db.scalar(select(User).where(User.email == settings.first_admin_email.lower()))
        if existing_admin:
            return
        db.add(
            User(
                email=settings.first_admin_email.lower(),
                full_name=settings.first_admin_name,
                hashed_password=hash_password(settings.first_admin_password),
                role=UserRole.ADMIN,
            )
        )
        db.commit()


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(_: Request, exc: RequestValidationError) -> JSONResponse:
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={"detail": "Validation failed", "errors": exc.errors()},
    )


@app.get("/health", tags=["System"])
def health() -> dict[str, str]:
    return {"status": "ok"}


app.include_router(auth.router, prefix=settings.api_v1_prefix)
app.include_router(tasks.router, prefix=settings.api_v1_prefix)
app.include_router(admin.router, prefix=settings.api_v1_prefix)
