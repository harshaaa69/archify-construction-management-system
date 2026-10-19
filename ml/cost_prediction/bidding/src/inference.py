
import json
from functools import lru_cache
from pathlib import Path

import joblib
import numpy as np
import pandas as pd


ROOT = Path(__file__).resolve().parents[1]
MODEL_PATH = ROOT / "models" / "construction_bidding_v2.joblib"
METADATA_PATH = ROOT / "models" / "construction_bidding_v2_metadata.json"


@lru_cache(maxsize=1)
def load_model():
    if not MODEL_PATH.is_file():
        raise FileNotFoundError(f"Model not found: {MODEL_PATH}")

    if not METADATA_PATH.is_file():
        raise FileNotFoundError(f"Metadata not found: {METADATA_PATH}")

    model = joblib.load(MODEL_PATH)
    metadata = json.loads(METADATA_PATH.read_text(encoding="utf-8"))

    required = [
        "model_name",
        "model_version",
        "feature_columns",
        "numerical_features",
        "categorical_features",
        "test_metrics",
    ]

    missing = [key for key in required if key not in metadata]

    if missing:
        raise ValueError(f"Missing metadata fields: {missing}")

    return model, metadata


@lru_cache(maxsize=1)
def get_supported_categories():
    model, metadata = load_model()
    pipeline = model.regressor_
    preprocessor = pipeline.named_steps["preprocessor"]
    categorical_pipeline = preprocessor.named_transformers_["categorical"]
    encoder = categorical_pipeline.named_steps["encoder"]

    return {
        feature: set(categories.tolist())
        for feature, categories in zip(
            metadata["categorical_features"],
            encoder.categories_,
        )
    }


def validate_project_data(data, metadata):
    if not isinstance(data, dict):
        raise TypeError("Prediction input must be a dictionary")

    features = metadata["feature_columns"]
    missing = [feature for feature in features if feature not in data]
    unexpected = [feature for feature in data if feature not in features]

    if missing:
        raise ValueError(f"Missing features: {missing}")

    if unexpected:
        raise ValueError(f"Unexpected features: {unexpected}")

    validated = {}

    for feature in metadata["numerical_features"]:
        value = data[feature]

        if isinstance(value, bool) or not isinstance(
            value, (int, float, np.integer, np.floating)
        ):
            raise ValueError(f"{feature} must be numeric")

        if not np.isfinite(value):
            raise ValueError(f"{feature} must be finite")

        validated[feature] = float(value)

    for feature in metadata["categorical_features"]:
        value = data[feature]

        if not isinstance(value, str) or not value.strip():
            raise ValueError(f"{feature} must be a non-empty string")

        validated[feature] = value.strip()

    if not 1 <= validated["bid_month"] <= 12:
        raise ValueError("bid_month must be between 1 and 12")

    if not 2000 <= validated["bid_year"] <= 2100:
        raise ValueError("bid_year must be between 2000 and 2100")

    integer_features = [
        "bid_year",
        "bid_month",
        "unique_pay_items",
        "unique_categories",
        "unique_units",
    ]

    for feature in integer_features:
        if not validated[feature].is_integer():
            raise ValueError(f"{feature} must be a whole number")

    for feature in [
        "unique_pay_items",
        "unique_categories",
        "unique_units",
    ]:
        if validated[feature] < 1:
            raise ValueError(f"{feature} must be at least 1")

    if validated["unique_categories"] > validated["unique_pay_items"]:
        raise ValueError("Categories cannot exceed pay items")

    if validated["unique_units"] > validated["unique_pay_items"]:
        raise ValueError("Units cannot exceed pay items")

    for feature in features:
        if feature.startswith("quantity_") and validated[feature] < 0:
            raise ValueError(f"{feature} cannot be negative")

    supported = get_supported_categories()

    for feature, allowed in supported.items():
        if validated[feature] not in allowed:
            raise ValueError(
                f"Unsupported {feature}: {validated[feature]}"
            )

    return {feature: validated[feature] for feature in features}


def predict_construction_bid(project_data):
    model, metadata = load_model()
    validated = validate_project_data(project_data, metadata)

    frame = pd.DataFrame(
        [validated],
        columns=metadata["feature_columns"],
    )

    prediction = float(model.predict(frame)[0])

    if not np.isfinite(prediction):
        raise ValueError("Invalid model prediction")

    return {
        "estimated_bid": round(max(prediction, 0.0), 2),
        "model_name": metadata["model_name"],
        "model_version": metadata["model_version"],
        "currency": metadata.get("currency", "Unverified"),
        "model_status": metadata.get(
            "deployment_status", "Experimental"
        ),
        "disclaimer": (
            "Experimental infrastructure contractor bid estimate. "
            "Currency is unverified. Not validated for Indian "
            "residential construction budgeting."
        ),
    }
