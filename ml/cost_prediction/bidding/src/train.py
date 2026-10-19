
import json
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import sklearn

from sklearn.compose import ColumnTransformer, TransformedTargetRegressor
from sklearn.dummy import DummyRegressor
from sklearn.ensemble import (
    HistGradientBoostingRegressor,
    RandomForestRegressor,
)
from sklearn.impute import SimpleImputer
from sklearn.metrics import (
    mean_absolute_error,
    mean_squared_error,
    r2_score,
)
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

from preprocessing import (
    CATEGORICAL_FEATURES,
    FEATURE_COLUMNS,
    NUMERICAL_FEATURES,
    TARGET,
    load_dataset,
    prepare_splits,
)


ROOT = Path(__file__).resolve().parents[1]
MODEL_DIR = ROOT / "models"
REPORT_DIR = ROOT / "reports"

MODEL_PATH = MODEL_DIR / "construction_bidding_v2.joblib"
METADATA_PATH = MODEL_DIR / "construction_bidding_v2_metadata.json"
RESULTS_PATH = REPORT_DIR / "training_results.json"

MODEL_DIR.mkdir(parents=True, exist_ok=True)
REPORT_DIR.mkdir(parents=True, exist_ok=True)


def build_preprocessor():
    numerical = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="median")),
        ]
    )

    categorical = Pipeline(
        steps=[
            (
                "imputer",
                SimpleImputer(strategy="most_frequent"),
            ),
            (
                "encoder",
                OneHotEncoder(
                    handle_unknown="ignore",
                    sparse_output=False,
                ),
            ),
        ]
    )

    return ColumnTransformer(
        transformers=[
            ("numerical", numerical, NUMERICAL_FEATURES),
            ("categorical", categorical, CATEGORICAL_FEATURES),
        ],
        remainder="drop",
    )


def build_model(estimator):
    pipeline = Pipeline(
        steps=[
            ("preprocessor", build_preprocessor()),
            ("regressor", estimator),
        ]
    )

    return TransformedTargetRegressor(
        regressor=pipeline,
        func=np.log1p,
        inverse_func=np.expm1,
        check_inverse=False,
    )


def calculate_metrics(model, features, actual):
    predicted = np.maximum(model.predict(features), 0)

    absolute_error = np.abs(
        actual.to_numpy(dtype=float) - predicted
    )

    percentage_error = (
        absolute_error /
        np.maximum(actual.to_numpy(dtype=float), 1e-9)
    ) * 100

    return {
        "mae": round(
            float(mean_absolute_error(actual, predicted)),
            4,
        ),
        "rmse": round(
            float(np.sqrt(mean_squared_error(actual, predicted))),
            4,
        ),
        "r2": round(
            float(r2_score(actual, predicted)),
            6,
        ),
        "median_percentage_error": round(
            float(np.median(percentage_error)),
            4,
        ),
    }


def main():
    print("\nARCHIFY CONTRACTOR BIDDING MODEL TRAINING")

    dataset = load_dataset()
    splits = prepare_splits(dataset)

    x_train, y_train, train_jobs = splits["train"]
    x_val, y_val, val_jobs = splits["validation"]
    x_test, y_test, test_jobs = splits["test"]

    print(f"Total records: {len(dataset):,}")
    print(f"Training: {len(x_train):,} records, {train_jobs:,} jobs")
    print(f"Validation: {len(x_val):,} records, {val_jobs:,} jobs")
    print(f"Testing: {len(x_test):,} records, {test_jobs:,} jobs")

    candidates = {
        "Dummy Median": DummyRegressor(strategy="median"),
        "Random Forest": RandomForestRegressor(
            n_estimators=120,
            min_samples_leaf=3,
            max_features=0.85,
            random_state=42,
            n_jobs=-1,
        ),
        "Histogram Gradient Boosting": HistGradientBoostingRegressor(
            max_iter=180,
            max_leaf_nodes=25,
            learning_rate=0.06,
            l2_regularization=1.0,
            random_state=42,
        ),
    }

    validation_results = {}
    best_name = None
    best_model = None
    best_mae = float("inf")

    for name, estimator in candidates.items():
        print(f"\nTraining: {name}")

        model = build_model(estimator)
        model.fit(x_train, y_train)

        metrics = calculate_metrics(model, x_val, y_val)
        validation_results[name] = metrics

        print(
            f"Validation MAE: {metrics['mae']:,.2f} | "
            f"RMSE: {metrics['rmse']:,.2f} | "
            f"R2: {metrics['r2']:.4f}"
        )

        if metrics["mae"] < best_mae:
            best_mae = metrics["mae"]
            best_name = name
            best_model = model

    if best_model is None or best_name is None:
        raise RuntimeError("No model was successfully trained")

    test_metrics = calculate_metrics(
        best_model,
        x_test,
        y_test,
    )

    print(f"\nSELECTED MODEL: {best_name}")
    print(f"TEST MAE: {test_metrics['mae']:,.2f}")
    print(f"TEST RMSE: {test_metrics['rmse']:,.2f}")
    print(f"TEST R2: {test_metrics['r2']:.4f}")
    print(
        "TEST MEDIAN PERCENTAGE ERROR: "
        f"{test_metrics['median_percentage_error']:.2f}%"
    )

    metadata = {
        "model_name": "ARCHIFY Contractor Bidding Estimator",
        "model_version": "2.0",
        "selected_algorithm": best_name,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "dataset": "bidding_scope_features.csv",
        "dataset_scope": "Historical infrastructure contractor bids",
        "target": TARGET,
        "feature_columns": FEATURE_COLUMNS,
        "numerical_features": NUMERICAL_FEATURES,
        "categorical_features": CATEGORICAL_FEATURES,
        "currency": "Unverified",
        "deployment_status": "Experimental",
        "selection_metric": "validation_mae",
        "split_strategy": "GroupShuffleSplit by job_id",
        "random_state": 42,
        "training_records": len(x_train),
        "validation_records": len(x_val),
        "test_records": len(x_test),
        "training_jobs": train_jobs,
        "validation_jobs": val_jobs,
        "test_jobs": test_jobs,
        "validation_results": validation_results,
        "test_metrics": test_metrics,
        "python_packages": {
            "scikit_learn": sklearn.__version__,
            "numpy": np.__version__,
            "pandas": pd.__version__,
        },
    }

    joblib.dump(best_model, MODEL_PATH)

    METADATA_PATH.write_text(
        json.dumps(metadata, indent=2),
        encoding="utf-8",
    )

    RESULTS_PATH.write_text(
        json.dumps(
            {
                "selected_model": best_name,
                "validation_results": validation_results,
                "test_metrics": test_metrics,
            },
            indent=2,
        ),
        encoding="utf-8",
    )

    print(f"\nModel saved: {MODEL_PATH}")
    print(f"Metadata saved: {METADATA_PATH}")
    print(f"Results saved: {RESULTS_PATH}")
    print("\nTRAINING COMPLETED")


if __name__ == "__main__":
    main()
