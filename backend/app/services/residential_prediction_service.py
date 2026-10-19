
import importlib.util
from functools import lru_cache
from pathlib import Path

from app.schemas.residential_prediction import (
    ResidentialPredictionRequest,
    ResidentialPredictionResponse,
)


PROJECT_ROOT = Path(__file__).resolve().parents[3]

ESTIMATOR_PATH = (
    PROJECT_ROOT
    / "ml"
    / "cost_prediction"
    / "residential"
    / "src"
    / "estimate.py"
)


@lru_cache(maxsize=1)
def load_estimator():
    if not ESTIMATOR_PATH.is_file():
        raise FileNotFoundError(
            f"Residential estimator not found: {ESTIMATOR_PATH}"
        )

    spec = importlib.util.spec_from_file_location(
        "archify_residential_estimator",
        ESTIMATOR_PATH,
    )

    if spec is None or spec.loader is None:
        raise ImportError("Unable to load residential estimator")

    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)

    return module.estimate_construction_cost


def predict_residential_cost(
    data: ResidentialPredictionRequest,
) -> ResidentialPredictionResponse:
    estimator = load_estimator()
    result = estimator(**data.model_dump())

    return ResidentialPredictionResponse(**result)
