
import importlib.util
from functools import lru_cache
from pathlib import Path
from types import ModuleType

from fastapi import HTTPException, status

from app.schemas.bidding_prediction import (
    BiddingPredictionRequest,
    BiddingPredictionResponse,
)


PROJECT_ROOT = Path(__file__).resolve().parents[3]
INFERENCE_PATH = (
    PROJECT_ROOT
    / "ml"
    / "cost_prediction"
    / "bidding"
    / "src"
    / "inference.py"
)


@lru_cache(maxsize=1)
def get_inference_module() -> ModuleType:
    if not INFERENCE_PATH.is_file():
        raise FileNotFoundError(
            f"Bidding inference module not found: {INFERENCE_PATH}"
        )

    spec = importlib.util.spec_from_file_location(
        "archify_bidding_v2_inference",
        INFERENCE_PATH,
    )

    if spec is None or spec.loader is None:
        raise ImportError("Unable to load bidding inference module")

    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)

    return module


def predict_project_bid(
    data: BiddingPredictionRequest,
) -> BiddingPredictionResponse:
    try:
        inference = get_inference_module()

        prediction = inference.predict_construction_bid(
            data.model_dump()
        )

        return BiddingPredictionResponse(**prediction)

    except (ValueError, TypeError) as error:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(error),
        ) from error

    except (FileNotFoundError, ImportError) as error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Construction bidding model is unavailable",
        ) from error

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to generate construction bidding prediction",
        ) from error


def get_bidding_model_info() -> dict:
    try:
        inference = get_inference_module()
        _, metadata = inference.load_model()

        return {
            "model_name": metadata["model_name"],
            "model_version": metadata["model_version"],
            "algorithm": metadata.get(
                "selected_algorithm", "Unknown"
            ),
            "feature_columns": metadata["feature_columns"],
            "currency": metadata.get("currency", "Unverified"),
            "deployment_status": metadata.get(
                "deployment_status", "Experimental"
            ),
            "dataset_scope": metadata.get(
                "dataset_scope", "Infrastructure contractor bids"
            ),
            "test_metrics": metadata["test_metrics"],
            "limitations": [
                "Currency is not independently verified",
                "Not validated for Indian residential construction",
                "Predictions may contain substantial estimation errors",
            ],
        }

    except (FileNotFoundError, ImportError) as error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Construction bidding model is unavailable",
        ) from error

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to load bidding model information",
        ) from error
