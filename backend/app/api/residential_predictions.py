
from fastapi import APIRouter, HTTPException, status

from app.schemas.residential_prediction import (
    ResidentialPredictionRequest,
    ResidentialPredictionResponse,
)

from app.services.residential_prediction_service import (
    predict_residential_cost,
)


router = APIRouter(
    prefix="/residential-predictions",
    tags=["Residential Cost Prediction"],
)


@router.post(
    "/predict",
    response_model=ResidentialPredictionResponse,
)
def predict_residential(
    data: ResidentialPredictionRequest,
):
    try:
        return predict_residential_cost(data)

    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(error),
        ) from error

    except (FileNotFoundError, ImportError) as error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Residential estimation service is unavailable",
        ) from error
