from fastapi import APIRouter

from app.api.auth import router as auth_router
from app.api.building_plans import router as building_plans_router
from app.api.materials import router as materials_router
from app.api.milestones import router as milestones_router
from app.api.projects import router as projects_router
from app.api.users import router as users_router


api_router = APIRouter()

api_router.include_router(auth_router)
api_router.include_router(users_router)
api_router.include_router(projects_router)
api_router.include_router(building_plans_router)
api_router.include_router(milestones_router)
api_router.include_router(materials_router)