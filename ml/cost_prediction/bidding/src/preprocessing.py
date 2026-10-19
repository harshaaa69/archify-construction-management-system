
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.model_selection import GroupShuffleSplit


ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = ROOT / "data" / "processed" / "bidding_scope_features.csv"

TARGET = "total_bid"
GROUP = "job_id"

NUMERICAL_FEATURES = [
    "bid_year",
    "bid_month",
    "unique_pay_items",
    "unique_categories",
    "unique_units",
    "quantity_TON",
    "quantity_CY",
    "quantity_LF",
    "quantity_SY",
    "quantity_SF",
    "quantity_LBS",
    "quantity_EACH",
]

CATEGORICAL_FEATURES = [
    "primary_location",
    "job_category_description",
]

FEATURE_COLUMNS = NUMERICAL_FEATURES + CATEGORICAL_FEATURES


def load_dataset():
    if not DATA_PATH.is_file():
        raise FileNotFoundError(f"Dataset not found: {DATA_PATH}")

    df = pd.read_csv(DATA_PATH, low_memory=False)

    required = FEATURE_COLUMNS + [TARGET, GROUP]
    missing = [column for column in required if column not in df.columns]

    if missing:
        raise ValueError(f"Missing columns: {missing}")

    df = df.drop_duplicates().copy()

    for column in NUMERICAL_FEATURES + [TARGET]:
        df[column] = pd.to_numeric(df[column], errors="coerce")
        df[column] = df[column].replace(
            [np.inf, -np.inf],
            np.nan,
        )

    df = df.dropna(subset=[TARGET, GROUP])
    df = df.loc[df[TARGET] > 0].copy()

    for column in CATEGORICAL_FEATURES:
        df[column] = df[column].astype("string")
        df[column] = df[column].str.strip()
        df[column] = df[column].replace("", pd.NA)
        df[column] = df[column].fillna("Unknown").astype(str)

    if len(df) < 20:
        raise ValueError("Not enough valid bidding records")

    if df[GROUP].nunique() < 10:
        raise ValueError("Not enough unique jobs for grouped splitting")

    return df


def prepare_splits(df):
    outer_split = GroupShuffleSplit(
        n_splits=1,
        test_size=0.20,
        random_state=42,
    )

    train_val_idx, test_idx = next(
        outer_split.split(df, groups=df[GROUP])
    )

    train_val = df.iloc[train_val_idx].copy()
    test = df.iloc[test_idx].copy()

    inner_split = GroupShuffleSplit(
        n_splits=1,
        test_size=0.20,
        random_state=43,
    )

    train_idx, val_idx = next(
        inner_split.split(
            train_val,
            groups=train_val[GROUP],
        )
    )

    train = train_val.iloc[train_idx].copy()
    validation = train_val.iloc[val_idx].copy()

    train_jobs = set(train[GROUP])
    val_jobs = set(validation[GROUP])
    test_jobs = set(test[GROUP])

    if train_jobs & val_jobs or train_jobs & test_jobs or val_jobs & test_jobs:
        raise ValueError("Job leakage detected between datasets")

    return {
        "train": (
            train[FEATURE_COLUMNS],
            train[TARGET],
            len(train_jobs),
        ),
        "validation": (
            validation[FEATURE_COLUMNS],
            validation[TARGET],
            len(val_jobs),
        ),
        "test": (
            test[FEATURE_COLUMNS],
            test[TARGET],
            len(test_jobs),
        ),
    }


if __name__ == "__main__":
    dataset = load_dataset()
    splits = prepare_splits(dataset)

    print("ARCHIFY CONTRACTOR BIDDING DATASET")
    print(f"Valid records: {len(dataset):,}")
    print(f"Unique jobs: {dataset[GROUP].nunique():,}")
    print(f"Features: {len(FEATURE_COLUMNS)}")

    for name, (features, target, jobs) in splits.items():
        print(
            f"{name}: {len(features):,} records, "
            f"{jobs:,} jobs, "
            f"median bid {target.median():,.2f}"
        )
