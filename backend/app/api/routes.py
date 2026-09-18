from fastapi import APIRouter

from app.api.auth import router as auth_router


router = APIRouter()


@router.get(
    "/health",
    tags=["System"],
)
def health_check():
    return {
        "status": "success",
        "message": "ARCHIFY API is running",
    }


router.include_router(auth_router)