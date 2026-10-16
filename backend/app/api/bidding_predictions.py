
from fastapi import APIRouter, Depends

from app.api.dependencies import get_current_user
from app.models.user import User
from app.schemas.bidding_prediction import (
    BiddingPredictionRequest,
    BiddingPredictionResponse,
)
from app.services.bidding_prediction_service import (
    get_bidding_model_info,
    predict_project_bid,
)


router = APIRouter(
    prefix="/bidding-predictions",
    tags=["Experimental Bidding Predictions"],
)


@router.post(
    "/predict",
    response_model=BiddingPredictionResponse,
)
def create_bidding_prediction(
    data: BiddingPredictionRequest,
    current_user: User = Depends(get_current_user),
):
    return predict_project_bid(data)


@router.get("/model-info")
def get_model_information(
    current_user: User = Depends(get_current_user),
):
    return get_bidding_model_info()
