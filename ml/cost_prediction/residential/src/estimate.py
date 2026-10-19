
from pathlib import Path
import argparse
import json
import math


def estimate_construction_cost(
    city,
    built_up_area_sqft,
    rate_per_sqft_inr,
    floors=1,
    contingency_percent=5,
    additional_cost_inr=0,
):
    if not isinstance(city, str) or not city.strip():
        raise ValueError("City is required")

    values = {
        "built_up_area_sqft": built_up_area_sqft,
        "rate_per_sqft_inr": rate_per_sqft_inr,
        "floors": floors,
        "contingency_percent": contingency_percent,
        "additional_cost_inr": additional_cost_inr,
    }

    for name, value in values.items():
        if isinstance(value, bool) or not isinstance(value, (int, float)):
            raise ValueError(f"{name} must be numeric")

        if not math.isfinite(value):
            raise ValueError(f"{name} must be finite")

    if built_up_area_sqft <= 0:
        raise ValueError("Built-up area must be greater than zero")

    if rate_per_sqft_inr <= 0:
        raise ValueError("Construction rate must be greater than zero")

    if floors < 1 or int(floors) != floors:
        raise ValueError("Floors must be a positive whole number")

    if not 0 <= contingency_percent <= 100:
        raise ValueError("Contingency must be between 0 and 100")

    if additional_cost_inr < 0:
        raise ValueError("Additional cost cannot be negative")

    base_cost = built_up_area_sqft * rate_per_sqft_inr
    subtotal = base_cost + additional_cost_inr
    contingency = subtotal * contingency_percent / 100
    total_cost = subtotal + contingency

    return {
        "city": city.strip(),
        "built_up_area_sqft": built_up_area_sqft,
        "floors": int(floors),
        "rate_per_sqft_inr": rate_per_sqft_inr,
        "base_construction_cost_inr": round(base_cost, 2),
        "additional_cost_inr": round(additional_cost_inr, 2),
        "contingency_percent": contingency_percent,
        "contingency_amount_inr": round(contingency, 2),
        "estimated_total_cost_inr": round(total_cost, 2),
        "currency": "INR",
        "estimation_method": "user_supplied_rate",
        "rate_source": "user_input",
        "model_status": "Engineering baseline, not trained ML",
        "disclaimer": (
            "Estimate based on user-provided construction rate. "
            "Land, approvals, taxes and other expenses are included "
            "only if accounted for in the supplied rate or additional cost."
        ),
    }


def main():
    parser = argparse.ArgumentParser(
        description="ARCHIFY Residential Construction Cost Estimator"
    )

    parser.add_argument("--city", default="Mysuru")
    parser.add_argument("--area", type=float, required=True)
    parser.add_argument("--rate", type=float, required=True)
    parser.add_argument("--floors", type=int, default=1)
    parser.add_argument("--contingency", type=float, default=5)
    parser.add_argument("--additional-cost", type=float, default=0)

    args = parser.parse_args()

    result = estimate_construction_cost(
        city=args.city,
        built_up_area_sqft=args.area,
        rate_per_sqft_inr=args.rate,
        floors=args.floors,
        contingency_percent=args.contingency,
        additional_cost_inr=args.additional_cost,
    )

    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
