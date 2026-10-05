from fastapi import APIRouter

from app.api.attendance import router as attendance_router
from app.api.auth import router as auth_router
from app.api.building_plans import router as building_plans_router
from app.api.consultations import router as consultations_router
from app.api.materials import router as materials_router
from app.api.milestones import router as milestones_router
from app.api.notifications import router as notifications_router
from app.api.projects import router as projects_router
from app.api.users import router as users_router
from app.api.wages import router as wages_router
from app.api.workers import router as workers_router


router = APIRouter()

router.include_router(auth_router)
router.include_router(users_router)
router.include_router(projects_router)
router.include_router(building_plans_router)
router.include_router(milestones_router)
router.include_router(materials_router)
router.include_router(workers_router)
router.include_router(attendance_router)
router.include_router(wages_router)
router.include_router(consultations_router)
router.include_router(notifications_router)