
import importlib.util
from functools import lru_cache
from pathlib import Path
from types import ModuleType

from fastapi import HTTPException, status

from app.schemas.material_estimation import (
    MaterialEstimationInfo,
    MaterialEstimationRequest,
    MaterialEstimationResponse,
)


PROJECT_ROOT = Path(__file__).resolve().parents[3]

INFERENCE_PATH = (
    PROJECT_ROOT
    / "ml"
    / "material_estimation"
    / "src"
    / "inference.py"
)


@lru_cache(maxsize=1)
def get_inference_module() -> ModuleType:
    if not INFERENCE_PATH.is_file():
        raise FileNotFoundError(
            "Material estimation inference module not found"
        )

    spec = importlib.util.spec_from_file_location(
        "archify_material_estimation_inference",
        INFERENCE_PATH,
    )

    if spec is None or spec.loader is None:
        raise ImportError(
            "Unable to load material estimation module"
        )

    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)

    return module


def estimate_project_materials(
    data: MaterialEstimationRequest,
) -> MaterialEstimationResponse:
    try:
        inference = get_inference_module()

        result = inference.estimate_materials(
            floor_area_m2=data.floor_area_m2,
            building_function=data.building_function,
            structure_type=data.structure_type,
            region=data.region,
        )

        return MaterialEstimationResponse(**result)

    except (ValueError, TypeError) as error:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(error),
        ) from error

    except (FileNotFoundError, ImportError) as error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Material estimation data is unavailable",
        ) from error

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Material estimation failed",
        ) from error


def get_material_estimation_info() -> MaterialEstimationInfo:
    try:
        inference = get_inference_module()

        return MaterialEstimationInfo(
            **inference.get_material_model_info()
        )

    except (FileNotFoundError, ImportError) as error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Material estimation data is unavailable",
        ) from error

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to load material estimation information",
        ) from error
