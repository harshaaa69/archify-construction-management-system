
from pydantic import BaseModel, ConfigDict, Field


class MaterialEstimationRequest(BaseModel):
    floor_area_m2: float = Field(
        gt=0,
        allow_inf_nan=False,
    )
    building_function: str = Field(min_length=1)
    structure_type: str = Field(min_length=1)
    region: str = Field(
        default="ASIA_IND",
        min_length=1,
    )

    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True,
    )


class MaterialQuantity(BaseModel):
    material: str
    intensity_p25_kg_per_m2: float
    intensity_p50_kg_per_m2: float
    intensity_p75_kg_per_m2: float
    quantity_p25_kg: float
    quantity_p50_kg: float
    quantity_p75_kg: float
    underlying_record_count: int


class MaterialEstimationResponse(BaseModel):
    floor_area_m2: float
    building_function: str
    structure_type: str
    region: str
    estimates: list[MaterialQuantity]
    estimation_method: str
    model_status: str
    disclaimer: str

    model_config = ConfigDict(extra="forbid")


class MaterialEstimationInfo(BaseModel):
    model_name: str
    model_version: str
    estimation_method: str
    model_type: str
    materials: list[str]
    supported_functions: list[str]
    supported_structures: list[str]
    supported_regions: list[str]
    material_intensity_unit: str
    quantity_unit: str
    percentiles: list[str]
    dataset_status: str
    limitations: list[str]
