
import json
from functools import lru_cache
from pathlib import Path

import joblib
import numpy as np
import pandas as pd


PROJECT_ROOT = Path(__file__).resolve().parent.parent
MODELS_DIR = PROJECT_ROOT / "models"

MODEL_PATH = MODELS_DIR / "construction_bidding_gb_v1.joblib"
METADATA_PATH = MODELS_DIR / "construction_bidding_gb_v1_metadata.json"


@lru_cache(maxsize=1)
def load_model():
    if not MODEL_PATH.is_file():
        raise FileNotFoundError(
            f"Model file not found: {MODEL_PATH}"
        )

    if not METADATA_PATH.is_file():
        raise FileNotFoundError(
            f"Metadata file not found: {METADATA_PATH}"
        )

    model = joblib.load(MODEL_PATH)

    metadata = json.loads(
        METADATA_PATH.read_text(encoding="utf-8")
    )

    required_keys = [
        "model_name",
        "model_version",
        "feature_columns",
        "numerical_features",
        "categorical_features",
        "currency",
        "deployment_status",
    ]

    missing_keys = [
        key for key in required_keys
        if key not in metadata
    ]

    if missing_keys:
        raise ValueError(
            f"Model metadata is missing: {missing_keys}"
        )

    return model, metadata


@lru_cache(maxsize=1)
def get_supported_categories():
    model, metadata = load_model()

    fitted_pipeline = model.regressor_
    preprocessor = fitted_pipeline.named_steps["preprocessor"]
    encoder = preprocessor.named_transformers_["categorical"]

    categorical_features = metadata["categorical_features"]

    return {
        feature: set(categories.tolist())
        for feature, categories in zip(
            categorical_features,
            encoder.categories_,
        )
    }


def validate_project_data(project_data, metadata):
    if not isinstance(project_data, dict):
        raise TypeError(
            "Project data must be a dictionary"
        )

    feature_columns = metadata["feature_columns"]
    numerical_features = metadata["numerical_features"]
    categorical_features = metadata["categorical_features"]

    missing_features = [
        feature for feature in feature_columns
        if feature not in project_data
    ]

    if missing_features:
        raise ValueError(
            f"Missing required features: {missing_features}"
        )

    unexpected_features = [
        feature for feature in project_data
        if feature not in feature_columns
    ]

    if unexpected_features:
        raise ValueError(
            f"Unexpected features: {unexpected_features}"
        )

    validated_data = {}

    for feature in numerical_features:
        value = project_data[feature]

        if isinstance(value, bool) or not isinstance(
            value,
            (int, float, np.integer, np.floating),
        ):
            raise ValueError(
                f"{feature} must be numeric"
            )

        if not np.isfinite(value):
            raise ValueError(
                f"{feature} must be finite"
            )

        validated_data[feature] = float(value)

    for feature in categorical_features:
        value = project_data[feature]

        if not isinstance(value, str) or not value.strip():
            raise ValueError(
                f"{feature} must be a non-empty string"
            )

        validated_data[feature] = value.strip()

    if not 1 <= validated_data["bid_month"] <= 12:
        raise ValueError(
            "bid_month must be between 1 and 12"
        )

    if not 2000 <= validated_data["bid_year"] <= 2100:
        raise ValueError(
            "bid_year must be between 2000 and 2100"
        )

    count_features = [
        "unique_pay_items",
        "unique_categories",
        "unique_units",
    ]

    quantity_features = [
        feature for feature in feature_columns
        if feature.startswith("quantity_")
    ]

    for feature in count_features + quantity_features:
        if validated_data[feature] < 0:
            raise ValueError(
                f"{feature} cannot be negative"
            )

    for feature in count_features + [
        "bid_year",
        "bid_month",
    ]:
        if not validated_data[feature].is_integer():
            raise ValueError(
                f"{feature} must be a whole number"
            )

    if validated_data["unique_pay_items"] < 1:
        raise ValueError(
            "unique_pay_items must be at least 1"
        )

    if validated_data["unique_categories"] < 1:
        raise ValueError(
            "unique_categories must be at least 1"
        )

    if validated_data["unique_units"] < 1:
        raise ValueError(
            "unique_units must be at least 1"
        )

    if (
        validated_data["unique_categories"]
        > validated_data["unique_pay_items"]
    ):
        raise ValueError(
            "unique_categories cannot exceed unique_pay_items"
        )

    if (
        validated_data["unique_units"]
        > validated_data["unique_pay_items"]
    ):
        raise ValueError(
            "unique_units cannot exceed unique_pay_items"
        )

    supported_categories = get_supported_categories()

    for feature, allowed_values in supported_categories.items():
        if validated_data[feature] not in allowed_values:
            raise ValueError(
                f"Unsupported value for {feature}: "
                f"{validated_data[feature]}"
            )

    return {
        feature: validated_data[feature]
        for feature in feature_columns
    }


def predict_construction_bid(project_data):
    model, metadata = load_model()

    validated_data = validate_project_data(
        project_data,
        metadata,
    )

    input_df = pd.DataFrame(
        [validated_data],
        columns=metadata["feature_columns"],
    )

    prediction = float(
        model.predict(input_df)[0]
    )

    if not np.isfinite(prediction):
        raise ValueError(
            "Model produced an invalid prediction"
        )

    return {
        "estimated_bid": round(
            max(prediction, 0.0),
            2,
        ),
        "model_name": metadata["model_name"],
        "model_version": metadata["model_version"],
        "currency": metadata["currency"],
        "model_status": metadata["deployment_status"],
        "disclaimer": (
            "Experimental infrastructure construction bid estimate. "
            "Not validated for residential construction budgeting."
        ),
    }
