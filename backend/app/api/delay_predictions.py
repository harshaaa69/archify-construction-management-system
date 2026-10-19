
from fastapi import APIRouter, Depends

from app.api.dependencies import get_current_user
from app.models.user import User
from app.schemas.delay_prediction import (
    DelayPredictionRequest,
    DelayPredictionResponse,
)
from app.services.delay_prediction_service import (
    get_delay_model_info,
    predict_project_delay,
)


router = APIRouter(
    prefix="/delay-predictions",
    tags=["Experimental Delay Risk Predictions"],
)


@router.post(
    "/predict",
    response_model=DelayPredictionResponse,
)
def create_delay_prediction(
    data: DelayPredictionRequest,
    current_user: User = Depends(get_current_user),
):
    return predict_project_delay(data)


@router.get("/model-info")
def get_model_information(
    current_user: User = Depends(get_current_user),
):
    return get_delay_model_info()
