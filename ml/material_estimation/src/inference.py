
from functools import lru_cache
from pathlib import Path

import numpy as np
import pandas as pd


MODULE_ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = MODULE_ROOT / "data" / "material_intensity.xlsx"

MATERIALS = (
    "concrete",
    "brick",
    "wood",
    "steel",
    "glass",
    "plastics",
    "aluminum",
    "copper",
)

REQUIRED_COLUMNS = {
    "function",
    "structure",
    "R5_32",
    "p_25",
    "p_50",
    "p_75",
    "raw_HF_db_count",
}


@lru_cache(maxsize=1)
def load_material_data():
    if not DATA_PATH.is_file():
        raise FileNotFoundError("Material intensity dataset not found")

    workbook = pd.read_excel(DATA_PATH, sheet_name=None)

    if set(workbook) != set(MATERIALS):
        raise ValueError("Unexpected material sheets in dataset")

    result = {}
    reference_combinations = None

    for material in MATERIALS:
        frame = workbook[material].copy()

        missing = REQUIRED_COLUMNS - set(frame.columns)

        if missing:
            raise ValueError(
                f"Missing columns in {material}: {sorted(missing)}"
            )

        for column in ("function", "structure", "R5_32"):
            if frame[column].isna().any():
                raise ValueError(
                    f"Missing category values in {material}"
                )

            frame[column] = frame[column].astype(str).str.strip()

            if frame[column].eq("").any():
                raise ValueError(
                    f"Empty category values in {material}"
                )

        for column in (
            "p_25",
            "p_50",
            "p_75",
            "raw_HF_db_count",
        ):
            frame[column] = pd.to_numeric(
                frame[column],
                errors="raise",
            )

        numerical = frame[
            ["p_25", "p_50", "p_75", "raw_HF_db_count"]
        ].to_numpy(dtype=float)

        if not np.isfinite(numerical).all():
            raise ValueError(
                f"Invalid numerical values in {material}"
            )

        if (numerical < 0).any():
            raise ValueError(
                f"Negative values detected in {material}"
            )

        if not (
            (frame["p_25"] <= frame["p_50"])
            & (frame["p_50"] <= frame["p_75"])
        ).all():
            raise ValueError(
                f"Inconsistent percentiles in {material}"
            )

        keys = ["function", "structure", "R5_32"]

        if frame.duplicated(subset=keys).any():
            raise ValueError(
                f"Duplicate material combinations in {material}"
            )

        combinations = set(
            frame[keys].itertuples(index=False, name=None)
        )

        if reference_combinations is None:
            reference_combinations = combinations
        elif combinations != reference_combinations:
            raise ValueError(
                f"Inconsistent combinations in {material}"
            )

        result[material] = frame.set_index(keys)

    return result


def get_material_model_info():
    data = load_material_data()
    frame = data["concrete"]

    return {
        "model_name": "ARCHIFY Material Intensity Estimator",
        "model_version": "1.0",
        "estimation_method": "Published percentile lookup",
        "model_type": "Reference-data calculation, not trained ML",
        "materials": list(MATERIALS),
        "supported_functions": sorted(
            frame.index.get_level_values("function").unique()
        ),
        "supported_structures": sorted(
            frame.index.get_level_values("structure").unique()
        ),
        "supported_regions": sorted(
            frame.index.get_level_values("R5_32").unique()
        ),
        "material_intensity_unit": "kg/m²",
        "quantity_unit": "kg",
        "percentiles": ["p_25", "p_50", "p_75"],
        "dataset_status": "Research reference data",
        "limitations": [
            "Estimates represent regional building material intensities",
            "Results are not a bill of quantities or structural design",
            "Reference percentiles are not project-specific prediction intervals",
            "Low underlying observation counts may reduce confidence",
            "Building function and structure codes require correct interpretation",
            "Not independently validated for ARCHIFY project estimates",
        ],
    }


def estimate_materials(
    floor_area_m2,
    building_function,
    structure_type,
    region,
):
    if isinstance(floor_area_m2, bool) or not isinstance(
        floor_area_m2,
        (int, float, np.integer, np.floating),
    ):
        raise ValueError("Floor area must be numeric")

    area = float(floor_area_m2)

    if not np.isfinite(area) or area <= 0:
        raise ValueError("Floor area must be a positive finite number")

    data = load_material_data()
    info = get_material_model_info()

    if building_function not in info["supported_functions"]:
        raise ValueError("Unsupported building function")

    if structure_type not in info["supported_structures"]:
        raise ValueError("Unsupported structure type")

    if region not in info["supported_regions"]:
        raise ValueError("Unsupported geographic region")

    key = (building_function, structure_type, region)
    estimates = []

    for material in MATERIALS:
        frame = data[material]

        if key not in frame.index:
            raise ValueError(
                f"Material combination unavailable for {material}"
            )

        record = frame.loc[key]

        low = float(record["p_25"])
        median = float(record["p_50"])
        high = float(record["p_75"])

        estimates.append(
            {
                "material": material,
                "intensity_p25_kg_per_m2": round(low, 4),
                "intensity_p50_kg_per_m2": round(median, 4),
                "intensity_p75_kg_per_m2": round(high, 4),
                "quantity_p25_kg": round(low * area, 2),
                "quantity_p50_kg": round(median * area, 2),
                "quantity_p75_kg": round(high * area, 2),
                "underlying_record_count": int(
                    record["raw_HF_db_count"]
                ),
            }
        )

    return {
        "floor_area_m2": area,
        "building_function": building_function,
        "structure_type": structure_type,
        "region": region,
        "estimates": estimates,
        "estimation_method": "Published percentile lookup",
        "model_status": "Experimental reference-data estimation",
        "disclaimer": (
            "Research-based material intensity estimate. "
            "Not a project-specific bill of quantities, "
            "structural design, or validated procurement estimate."
        ),
    }
