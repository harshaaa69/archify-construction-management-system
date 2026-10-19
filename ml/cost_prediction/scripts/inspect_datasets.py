
from pathlib import Path
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]

DATASETS = [
    ROOT / "data" / "construction_estimates.csv",
    ROOT / "data" / "project_bids" / "train_raw.csv",
    ROOT / "data" / "project_bids" / "train_summary.csv",
    ROOT / "data" / "processed" / "bidding_features.csv",
    ROOT / "data" / "processed" / "bidding_scope_features.csv",
    ROOT / "residential" / "data" / "residential_costs.csv",
]

def inspect_dataset(path):
    print(f"\n{'=' * 65}")
    print(f"DATASET: {path.name}")
    print(f"{'=' * 65}")

    if not path.exists():
        print("Status: NOT FOUND")
        return

    try:
        df = pd.read_csv(path, low_memory=False)
    except Exception as error:
        print(f"Unable to read dataset: {error}")
        return

    print(f"Rows: {len(df):,}")
    print(f"Columns: {len(df.columns)}")
    print(f"Duplicate rows: {df.duplicated().sum():,}")

    print("\nCOLUMN INFORMATION")
    for column in df.columns:
        missing = df[column].isna().sum()
        print(
            f"{column} | "
            f"{df[column].dtype} | "
            f"Missing: {missing:,}"
        )

    print("\nFIRST 3 RECORDS")
    print(df.head(3).to_string(index=False, max_cols=15))

    print("\nNUMERICAL SUMMARY")
    numerical = df.select_dtypes(include="number")

    if not numerical.empty:
        print(numerical.describe().round(2).to_string())
    else:
        print("No numerical columns found.")

def main():
    print("ARCHIFY - COST PREDICTION DATASET INSPECTION")

    for path in DATASETS:
        inspect_dataset(path)

    print("\nDataset inspection completed.")

if __name__ == "__main__":
    main()
