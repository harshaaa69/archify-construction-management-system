from fastapi import APIRouter

from app.api import (
    admin,
    attendance,
    auth,
    bidding_predictions,
    building_plans,
    consultations,
    delay_predictions,
    material_estimations,
    material_usage,
    materials,
    messages,
    milestones,
    notifications,
    portfolios,
    projects,
    reports,
    residential_predictions,
    reviews,
    site_updates,
    users,
    wages,
    worker_self,
    workers,
)


router = APIRouter()

router.include_router(auth.router)
router.include_router(users.router)
router.include_router(projects.router)
router.include_router(building_plans.router)
router.include_router(milestones.router)
router.include_router(site_updates.router)
router.include_router(materials.router)
router.include_router(material_usage.router)
router.include_router(workers.router)
router.include_router(attendance.router)
router.include_router(wages.router)
router.include_router(worker_self.router)
router.include_router(consultations.router)
router.include_router(messages.router)
router.include_router(notifications.router)
router.include_router(reviews.router)
router.include_router(portfolios.router)
router.include_router(bidding_predictions.router)
router.include_router(residential_predictions.router)
router.include_router(delay_predictions.router)
router.include_router(material_estimations.router)
router.include_router(reports.router)
router.include_router(admin.router)