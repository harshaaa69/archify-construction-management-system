
import json
from functools import lru_cache
from pathlib import Path

import joblib
import numpy as np
import pandas as pd


MODULE_ROOT = Path(__file__).resolve().parents[1]
MODEL_PATH = MODULE_ROOT / "models" / "construction_delay_risk_v1.joblib"
METADATA_PATH = (
    MODULE_ROOT / "models" / "construction_delay_risk_v1_metadata.json"
)


@lru_cache(maxsize=1)
def load_model():
    if not MODEL_PATH.is_file():
        raise FileNotFoundError(f"Model not found: {MODEL_PATH}")

    if not METADATA_PATH.is_file():
        raise FileNotFoundError(f"Metadata not found: {METADATA_PATH}")

    model = joblib.load(MODEL_PATH)
    metadata = json.loads(METADATA_PATH.read_text(encoding="utf-8"))

    return model, metadata


def validate_project_data(data, metadata):
    if not isinstance(data, dict):
        raise ValueError("Project data must be an object")

    required = set(metadata["feature_columns"])
    supplied = set(data)

    missing = sorted(required - supplied)
    extra = sorted(supplied - required)

    if missing:
        raise ValueError(f"Missing features: {missing}")

    if extra:
        raise ValueError(f"Unexpected features: {extra}")

    cleaned = {}

    for feature in metadata["numerical_features"]:
        value = data[feature]

        if isinstance(value, bool) or not isinstance(
            value, (int, float, np.integer, np.floating)
        ):
            raise ValueError(f"{feature} must be numeric")

        if not np.isfinite(value):
            raise ValueError(f"{feature} must be finite")

        if value < 0:
            raise ValueError(f"{feature} cannot be negative")

        cleaned[feature] = float(value)

    if not 0 <= cleaned["Project_Progress_Percent"] <= 100:
        raise ValueError("Project progress must be between 0 and 100")

    if cleaned["Planned_Duration_Months"] <= 0:
        raise ValueError("Planned duration must be greater than zero")

    for feature in [
        "Planned_Duration_Months",
        "Number_of_Workers",
        "Safety_Incidents",
    ]:
        if not cleaned[feature].is_integer():
            raise ValueError(f"{feature} must be a whole number")

    for feature in metadata["categorical_features"]:
        value = data[feature]

        if not isinstance(value, str) or not value.strip():
            raise ValueError(f"{feature} must be a non-empty string")

        value = value.strip()
        supported = metadata["supported_categories"][feature]

        if value not in supported:
            raise ValueError(
                f"Unsupported {feature}: {value}. Allowed: {supported}"
            )

        cleaned[feature] = value

    return {
        feature: cleaned[feature]
        for feature in metadata["feature_columns"]
    }


def predict_delay_risk(project_data):
    model, metadata = load_model()
    validated = validate_project_data(project_data, metadata)

    frame = pd.DataFrame(
        [validated],
        columns=metadata["feature_columns"],
    )

    probability = float(model.predict_proba(frame)[0, 1])

    if not np.isfinite(probability):
        raise ValueError("Model returned an invalid probability")

    threshold = float(metadata["classification_threshold"])
    predicted_label = "Yes" if probability >= threshold else "No"

    return {
        "delay_risk": predicted_label,
        "delay_probability": round(probability, 4),
        "risk_percentage": round(probability * 100, 2),
        "model_name": metadata["model_name"],
        "model_version": metadata["model_version"],
        "model_status": metadata["deployment_status"],
        "disclaimer": (
            "Experimental delay risk estimate trained on synthetic data. "
            "Not validated for real construction project decisions."
        ),
    }
