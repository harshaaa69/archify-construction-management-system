
import importlib.util
from functools import lru_cache
from pathlib import Path
from types import ModuleType

from fastapi import HTTPException, status

from app.schemas.delay_prediction import (
    DelayPredictionRequest,
    DelayPredictionResponse,
)


PROJECT_ROOT = Path(__file__).resolve().parents[3]
INFERENCE_PATH = (
    PROJECT_ROOT / "ml" / "delay_prediction" / "src" / "inference.py"
)


@lru_cache(maxsize=1)
def get_inference_module() -> ModuleType:
    if not INFERENCE_PATH.is_file():
        raise FileNotFoundError("Delay prediction inference file not found")

    spec = importlib.util.spec_from_file_location(
        "archify_delay_prediction_inference",
        INFERENCE_PATH,
    )

    if spec is None or spec.loader is None:
        raise ImportError("Unable to load delay prediction inference")

    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)

    return module


def predict_project_delay(
    data: DelayPredictionRequest,
) -> DelayPredictionResponse:
    try:
        inference = get_inference_module()
        result = inference.predict_delay_risk(data.model_dump())

        return DelayPredictionResponse(**result)

    except (ValueError, TypeError) as error:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(error),
        ) from error

    except (FileNotFoundError, ImportError) as error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Delay prediction model is unavailable",
        ) from error

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Delay prediction failed",
        ) from error


def get_delay_model_info() -> dict:
    try:
        inference = get_inference_module()
        _, metadata = inference.load_model()

        return {
            "model_name": metadata["model_name"],
            "model_version": metadata["model_version"],
            "algorithm": metadata["algorithm"],
            "feature_columns": metadata["feature_columns"],
            "supported_categories": metadata["supported_categories"],
            "test_metrics": metadata["test_metrics"],
            "dataset_type": metadata["dataset_type"],
            "deployment_status": metadata["deployment_status"],
            "limitations": metadata["limitations"],
        }

    except (FileNotFoundError, ImportError) as error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Delay prediction model is unavailable",
        ) from error

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to load delay model information",
        ) from error
