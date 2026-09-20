from fastapi import APIRouter

from app.api.auth import router as auth_router
from app.api.building_plans import router as building_plans_router
from app.api.projects import router as projects_router
from app.api.users import router as users_router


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
router.include_router(users_router)
router.include_router(projects_router)
router.include_router(building_plans_router)