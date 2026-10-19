
import json
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler


PROJECT_ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = PROJECT_ROOT / "data" / "construction_delay_projects.csv"
MODELS_DIR = PROJECT_ROOT / "models"
REPORTS_DIR = PROJECT_ROOT / "reports"

MODEL_PATH = MODELS_DIR / "construction_delay_risk_v1.joblib"
METADATA_PATH = MODELS_DIR / "construction_delay_risk_v1_metadata.json"
REPORT_PATH = REPORTS_DIR / "training_results.json"

NUMERICAL_FEATURES = [
    "Planned_Duration_Months",
    "Project_Progress_Percent",
    "Budget_Million_DZD",
    "Cost_Used_Percent",
    "Number_of_Workers",
    "Safety_Incidents",
]

CATEGORICAL_FEATURES = [
    "Project_Type",
    "Region",
    "Material_Availability",
    "Equipment_Availability",
    "Weather_Risk",
    "Supplier_Delay",
    "Project_Complexity",
]

FEATURE_COLUMNS = NUMERICAL_FEATURES + CATEGORICAL_FEATURES
TARGET_COLUMN = "Delay_Risk"


def load_dataset():
    if not DATA_PATH.is_file():
        raise FileNotFoundError(f"Dataset not found: {DATA_PATH}")

    df = pd.read_csv(DATA_PATH)

    required_columns = ["Project_ID", *FEATURE_COLUMNS, TARGET_COLUMN]
    missing_columns = [
        column for column in required_columns if column not in df.columns
    ]

    if missing_columns:
        raise ValueError(f"Missing dataset columns: {missing_columns}")

    if df.empty:
        raise ValueError("Dataset is empty")

    if df["Project_ID"].isna().any():
        raise ValueError("Project IDs contain missing values")

    if df["Project_ID"].duplicated().any():
        raise ValueError("Duplicate project IDs detected")

    if df[FEATURE_COLUMNS + [TARGET_COLUMN]].isna().any().any():
        raise ValueError("Dataset contains missing feature or target values")

    for column in NUMERICAL_FEATURES:
        df[column] = pd.to_numeric(df[column], errors="raise")

        if not np.isfinite(df[column].to_numpy(dtype=float)).all():
            raise ValueError(f"Invalid numeric values in {column}")

    for column in CATEGORICAL_FEATURES:
        df[column] = df[column].astype(str).str.strip()

        if df[column].eq("").any():
            raise ValueError(f"Empty category values in {column}")

    labels = df[TARGET_COLUMN].astype(str).str.strip()

    if not labels.isin(["Yes", "No"]).all():
        raise ValueError("Delay_Risk must contain only Yes or No")

    df[TARGET_COLUMN] = labels.map({"No": 0, "Yes": 1})

    if df[TARGET_COLUMN].nunique() != 2:
        raise ValueError("Both target classes are required")

    return df


def build_pipeline(classifier):
    numeric_pipeline = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
        ]
    )

    categorical_pipeline = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="most_frequent")),
            (
                "encoder",
                OneHotEncoder(handle_unknown="ignore"),
            ),
        ]
    )

    preprocessor = ColumnTransformer(
        transformers=[
            ("numeric", numeric_pipeline, NUMERICAL_FEATURES),
            ("categorical", categorical_pipeline, CATEGORICAL_FEATURES),
        ]
    )

    return Pipeline(
        steps=[
            ("preprocessor", preprocessor),
            ("classifier", classifier),
        ]
    )


def evaluate_model(model, x_test, y_test):
    predictions = model.predict(x_test)
    probabilities = model.predict_proba(x_test)[:, 1]

    return {
        "accuracy": float(accuracy_score(y_test, predictions)),
        "precision": float(
            precision_score(y_test, predictions, zero_division=0)
        ),
        "recall": float(
            recall_score(y_test, predictions, zero_division=0)
        ),
        "f1_score": float(
            f1_score(y_test, predictions, zero_division=0)
        ),
        "roc_auc": float(roc_auc_score(y_test, probabilities)),
        "confusion_matrix": confusion_matrix(
            y_test, predictions, labels=[0, 1]
        ).tolist(),
        "classification_report": classification_report(
            y_test,
            predictions,
            labels=[0, 1],
            target_names=["No Delay Risk", "Delay Risk"],
            output_dict=True,
            zero_division=0,
        ),
    }


def main():
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)

    df = load_dataset()

    x = df[FEATURE_COLUMNS].copy()
    y = df[TARGET_COLUMN].copy()

    x_train, x_test, y_train, y_test = train_test_split(
        x,
        y,
        test_size=0.2,
        random_state=42,
        stratify=y,
    )

    models = {
        "Logistic Regression": build_pipeline(
            LogisticRegression(
                max_iter=2000,
                class_weight="balanced",
                random_state=42,
            )
        ),
        "Random Forest": build_pipeline(
            RandomForestClassifier(
                n_estimators=200,
                max_depth=12,
                min_samples_leaf=3,
                class_weight="balanced",
                random_state=42,
                n_jobs=-1,
            )
        ),
    }

    results = {}

    print("ARCHIFY - DELAY RISK PREDICTION")
    print("=" * 50)
    print("Dataset records:", len(df))
    print("Training records:", len(x_train))
    print("Testing records:", len(x_test))
    print("Input features:", len(FEATURE_COLUMNS))
    print("Target distribution:", y.value_counts().to_dict())

    for model_name, model in models.items():
        print(f"\nTraining: {model_name}")

        model.fit(x_train, y_train)

        metrics = evaluate_model(model, x_test, y_test)
        results[model_name] = metrics

        print("Accuracy:", round(metrics["accuracy"], 4))
        print("Precision:", round(metrics["precision"], 4))
        print("Recall:", round(metrics["recall"], 4))
        print("F1 Score:", round(metrics["f1_score"], 4))
        print("ROC-AUC:", round(metrics["roc_auc"], 4))
        print("Confusion Matrix:", metrics["confusion_matrix"])

    selected_name = max(
        results,
        key=lambda name: (
            results[name]["f1_score"],
            results[name]["roc_auc"],
        ),
    )

    selected_model = models[selected_name]

    joblib.dump(selected_model, MODEL_PATH)

    categories = {
        feature: sorted(df[feature].unique().tolist())
        for feature in CATEGORICAL_FEATURES
    }

    metadata = {
        "model_name": "ARCHIFY Experimental Construction Delay Risk Predictor",
        "model_version": "1.0",
        "algorithm": selected_name,
        "dataset_type": "Synthetic construction project data",
        "dataset_records": int(len(df)),
        "training_records": int(len(x_train)),
        "testing_records": int(len(x_test)),
        "feature_columns": FEATURE_COLUMNS,
        "numerical_features": NUMERICAL_FEATURES,
        "categorical_features": CATEGORICAL_FEATURES,
        "supported_categories": categories,
        "target_column": TARGET_COLUMN,
        "target_mapping": {"No": 0, "Yes": 1},
        "classification_threshold": 0.5,
        "evaluation_method": "Stratified 80/20 split, random_state=42",
        "selection_metric": "Test F1 score, then ROC-AUC",
        "test_metrics": results[selected_name],
        "deployment_status": "Experimental only",
        "limitations": [
            "Trained on synthetic rather than real construction outcomes",
            "Performance may not generalize to real construction projects",
            "Dataset originates from a different geographic and economic context",
            "Budget feature is denominated in millions of Algerian dinars",
            "Requires reliable during-construction input measurements",
            "Model selection and evaluation reuse the same held-out test split",
        ],
        "trained_at": datetime.now(timezone.utc).isoformat(),
    }

    METADATA_PATH.write_text(
        json.dumps(metadata, indent=4),
        encoding="utf-8",
    )

    report = {
        "dataset_records": int(len(df)),
        "training_records": int(len(x_train)),
        "testing_records": int(len(x_test)),
        "model_results": results,
        "selected_model": selected_name,
        "selection_note": (
            "Exploratory comparison only. The test split was used "
            "for both model selection and reported evaluation."
        ),
    }

    REPORT_PATH.write_text(
        json.dumps(report, indent=4),
        encoding="utf-8",
    )

    loaded_model = joblib.load(MODEL_PATH)

    original_predictions = selected_model.predict_proba(x_test)
    loaded_predictions = loaded_model.predict_proba(x_test)

    np.testing.assert_allclose(
        original_predictions,
        loaded_predictions,
        rtol=0,
        atol=1e-12,
    )

    print("\n" + "=" * 50)
    print("SELECTED MODEL:", selected_name)
    print("MODEL PATH:", MODEL_PATH)
    print("METADATA PATH:", METADATA_PATH)
    print("REPORT PATH:", REPORT_PATH)
    print("MODEL RELOAD TEST: PASSED")
    print("STATUS: EXPERIMENTAL ONLY")


if __name__ == "__main__":
    main()
