
from fastapi import APIRouter, Depends

from app.api.dependencies import get_current_user
from app.models.user import User
from app.schemas.material_estimation import (
    MaterialEstimationInfo,
    MaterialEstimationRequest,
    MaterialEstimationResponse,
)
from app.services.material_estimation_service import (
    estimate_project_materials,
    get_material_estimation_info,
)


router = APIRouter(
    prefix="/material-estimations",
    tags=["Material Estimation"],
)


@router.post(
    "/estimate",
    response_model=MaterialEstimationResponse,
)
def create_material_estimation(
    data: MaterialEstimationRequest,
    current_user: User = Depends(get_current_user),
):
    return estimate_project_materials(data)


@router.get(
    "/model-info",
    response_model=MaterialEstimationInfo,
)
def get_estimation_information(
    current_user: User = Depends(get_current_user),
):
    return get_material_estimation_info()
