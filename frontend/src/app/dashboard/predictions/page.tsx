
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle, ArrowUpRight, BarChart3, Calculator,
  CheckCircle2, FlaskConical, Layers3, RefreshCw, X,
} from "lucide-react";
import Sidebar from "@/components/dashboard/sidebar";
import Topbar from "@/components/dashboard/topbar";
import {
  clearSession, getAccessToken, getStoredUser,
} from "@/lib/auth-storage";
import type { User } from "@/types/auth";
import "../dashboard.css";
import "./predictions.css";

type Tab = "residential" | "delay" | "materials" | "bidding";

type ResidentialResult = {
  city: string;
  built_up_area_sqft: number;
  floors: number;
  rate_per_sqft_inr: number;
  base_construction_cost_inr: number;
  additional_cost_inr: number;
  contingency_percent: number;
  contingency_amount_inr: number;
  estimated_total_cost_inr: number;
  currency: "INR";
  estimation_method: string;
  rate_source: string;
  model_status: string;
  disclaimer: string;
};

type DelayResult = {
  delay_risk: string;
  delay_probability: number;
  risk_percentage: number;
  model_name: string;
  model_version: string;
  model_status: string;
  disclaimer: string;
};

type MaterialQuantity = {
  material: string;
  intensity_p25_kg_per_m2: number;
  intensity_p50_kg_per_m2: number;
  intensity_p75_kg_per_m2: number;
  quantity_p25_kg: number;
  quantity_p50_kg: number;
  quantity_p75_kg: number;
  underlying_record_count: number;
};

type MaterialResult = {
  floor_area_m2: number;
  building_function: string;
  structure_type: string;
  region: string;
  estimates: MaterialQuantity[];
  estimation_method: string;
  model_status: string;
  disclaimer: string;
};

type MaterialInfo = {
  model_name: string;
  model_version: string;
  estimation_method: string;
  model_type: string;
  materials: string[];
  supported_functions: string[];
  supported_structures: string[];
  supported_regions: string[];
  material_intensity_unit: string;
  quantity_unit: string;
  percentiles: string[];
  dataset_status: string;
  limitations: string[];
};

type BiddingResult = {
  estimated_bid: number;
  model_name: string;
  model_version: string;
  currency: string;
  model_status: string;
  disclaimer: string;
};

type ResidentialForm = {
  city: string;
  built_up_area_sqft: string;
  rate_per_sqft_inr: string;
  floors: string;
  contingency_percent: string;
  additional_cost_inr: string;
};

type DelayForm = {
  Planned_Duration_Months: string;
  Project_Progress_Percent: string;
  Budget_Million_DZD: string;
  Cost_Used_Percent: string;
  Number_of_Workers: string;
  Safety_Incidents: string;
  Project_Type: string;
  Region: string;
  Material_Availability: string;
  Equipment_Availability: string;
  Weather_Risk: string;
  Supplier_Delay: string;
  Project_Complexity: string;
};

type MaterialForm = {
  floor_area_m2: string;
  building_function: string;
  structure_type: string;
  region: string;
};

type BiddingForm = {
  bid_year: string;
  bid_month: string;
  unique_pay_items: string;
  unique_categories: string;
  unique_units: string;
  quantity_TON: string;
  quantity_CY: string;
  quantity_LF: string;
  quantity_SY: string;
  quantity_SF: string;
  quantity_LBS: string;
  quantity_EACH: string;
  primary_location: string;
  job_category_description: string;
};

const initialResidential: ResidentialForm = {
  city: "",
  built_up_area_sqft: "",
  rate_per_sqft_inr: "",
  floors: "1",
  contingency_percent: "5",
  additional_cost_inr: "0",
};

const initialDelay: DelayForm = {
  Planned_Duration_Months: "",
  Project_Progress_Percent: "",
  Budget_Million_DZD: "",
  Cost_Used_Percent: "",
  Number_of_Workers: "",
  Safety_Incidents: "0",
  Project_Type: "",
  Region: "",
  Material_Availability: "",
  Equipment_Availability: "",
  Weather_Risk: "",
  Supplier_Delay: "",
  Project_Complexity: "",
};

const initialBidding: BiddingForm = {
  bid_year: String(new Date().getFullYear()),
  bid_month: String(new Date().getMonth() + 1),
  unique_pay_items: "",
  unique_categories: "",
  unique_units: "",
  quantity_TON: "0",
  quantity_CY: "0",
  quantity_LF: "0",
  quantity_SY: "0",
  quantity_SF: "0",
  quantity_LBS: "0",
  quantity_EACH: "0",
  primary_location: "",
  job_category_description: "",
};

const initialMaterials: MaterialForm = {
  floor_area_m2: "",
  building_function: "",
  structure_type: "",
  region: "",
};

const currency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 2,
  }).format(amount);

const numeric = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(amount);

function readable(value: string) {
  return value.replaceAll("_", " ");
}

function errorDetail(data: unknown, fallback: string) {
  if (!data || typeof data !== "object" || !("detail" in data)) {
    return fallback;
  }
  if (typeof data.detail === "string") return data.detail;
  if (Array.isArray(data.detail)) {
    return data.detail.map((entry: unknown) =>
      entry && typeof entry === "object" && "msg" in entry
        ? String(entry.msg)
        : "Invalid input",
    ).join("; ");
  }
  return fallback;
}

async function api<T>(
  endpoint: string,
  token: string,
  payload?: Record<string, number | string>,
): Promise<T> {
  const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");
  if (!base) throw new Error("NEXT_PUBLIC_API_URL is not configured.");

  let response: Response;

  try {
    response = await fetch(`${base}${endpoint}`, {
      method: payload ? "POST" : "GET",
      cache: "no-store",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      ...(payload ? { body: JSON.stringify(payload) } : {}),
    });
  } catch {
    throw new Error("Unable to connect to the FastAPI server.");
  }

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(errorDetail(data, `Request failed (${response.status})`));
  }

  return data as T;
}

function Field({
  label, value, onChange, type = "text", min, max, step,
  placeholder, required = true,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "number";
  min?: number;
  max?: number;
  step?: string;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <label className="pr-field">
      <span>{label}</span>
      <input
        type={type}
        required={required}
        min={min}
        max={max}
        step={step ?? (type === "number" ? "any" : undefined)}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function ResultNotice({
  status, disclaimer,
}: {
  status: string;
  disclaimer: string;
}) {
  return (
    <div className="pr-result-notice">
      <span>Model status: {readable(status)}</span>
      <p>{disclaimer}</p>
    </div>
  );
}

export default function PredictionsPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [tab, setTab] = useState<Tab>("residential");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [residential, setResidential] =
    useState<ResidentialForm>(initialResidential);
  const [delay, setDelay] = useState<DelayForm>(initialDelay);
  const [materials, setMaterials] = useState<MaterialForm>(initialMaterials);
  const [bidding, setBidding] = useState<BiddingForm>(initialBidding);

  const [residentialResult, setResidentialResult] =
    useState<ResidentialResult | null>(null);
  const [delayResult, setDelayResult] =
    useState<DelayResult | null>(null);
  const [materialResult, setMaterialResult] =
    useState<MaterialResult | null>(null);
  const [biddingResult, setBiddingResult] =
    useState<BiddingResult | null>(null);
  const [materialInfo, setMaterialInfo] =
    useState<MaterialInfo | null>(null);
  const [materialInfoError, setMaterialInfoError] = useState("");

  useEffect(() => {
  async function initialize() {
    const token = getAccessToken();
    const stored = getStoredUser();

    if (!token || !stored) {
      clearSession();
      router.replace("/login");
      return;
    }

    if (stored.role === "worker") {
      router.replace("/worker");
      return;
    }

    setUser(stored);
  }

  void initialize();
}, [router]);

  async function loadMaterialInfo() {
    const token = getAccessToken();
    if (!token) return;

    setMaterialInfoError("");

    try {
      const info = await api<MaterialInfo>(
        "/material-estimations/model-info", token,
      );

      setMaterialInfo(info);
      setMaterials((previous) => ({
        ...previous,
        building_function:
          previous.building_function || info.supported_functions[0] || "",
        structure_type:
          previous.structure_type || info.supported_structures[0] || "",
        region: previous.region || info.supported_regions[0] || "",
      }));
    } catch (reason) {
      setMaterialInfoError(
        reason instanceof Error ? reason.message : "Model information unavailable.",
      );
    }
  }

  function switchTab(next: Tab) {
    setTab(next);
    setError("");
    if (next === "materials" && !materialInfo) {
      void loadMaterialInfo();
    }
  }

  async function submitResidential(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = getAccessToken();
    if (!token) return;
    setBusy(true);
    setError("");
    setResidentialResult(null);

    try {
      const result = await api<ResidentialResult>(
        "/residential-predictions/predict", token,
        {
          city: residential.city.trim(),
          built_up_area_sqft: Number(residential.built_up_area_sqft),
          rate_per_sqft_inr: Number(residential.rate_per_sqft_inr),
          floors: Number(residential.floors),
          contingency_percent: Number(residential.contingency_percent),
          additional_cost_inr: Number(residential.additional_cost_inr),
        },
      );
      setResidentialResult(result);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Estimation failed.");
    } finally {
      setBusy(false);
    }
  }

  async function submitDelay(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = getAccessToken();
    if (!token) return;
    setBusy(true);
    setError("");
    setDelayResult(null);

    try {
      const payload: Record<string, string | number> = {
        Planned_Duration_Months: Number(delay.Planned_Duration_Months),
        Project_Progress_Percent: Number(delay.Project_Progress_Percent),
        Budget_Million_DZD: Number(delay.Budget_Million_DZD),
        Cost_Used_Percent: Number(delay.Cost_Used_Percent),
        Number_of_Workers: Number(delay.Number_of_Workers),
        Safety_Incidents: Number(delay.Safety_Incidents),
        Project_Type: delay.Project_Type.trim(),
        Region: delay.Region.trim(),
        Material_Availability: delay.Material_Availability.trim(),
        Equipment_Availability: delay.Equipment_Availability.trim(),
        Weather_Risk: delay.Weather_Risk.trim(),
        Supplier_Delay: delay.Supplier_Delay.trim(),
        Project_Complexity: delay.Project_Complexity.trim(),
      };

      setDelayResult(await api<DelayResult>(
        "/delay-predictions/predict", token, payload,
      ));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Prediction failed.");
    } finally {
      setBusy(false);
    }
  }

  async function submitMaterials(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = getAccessToken();
    if (!token) return;
    setBusy(true);
    setError("");
    setMaterialResult(null);

    try {
      setMaterialResult(await api<MaterialResult>(
        "/material-estimations/estimate", token,
        {
          floor_area_m2: Number(materials.floor_area_m2),
          building_function: materials.building_function,
          structure_type: materials.structure_type,
          region: materials.region,
        },
      ));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Estimation failed.");
    } finally {
      setBusy(false);
    }
  }

  async function submitBidding(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = getAccessToken();
    if (!token) return;
    setBusy(true);
    setError("");
    setBiddingResult(null);

    try {
      const payload: Record<string, string | number> = {
        bid_year: Number(bidding.bid_year),
        bid_month: Number(bidding.bid_month),
        unique_pay_items: Number(bidding.unique_pay_items),
        unique_categories: Number(bidding.unique_categories),
        unique_units: Number(bidding.unique_units),
        primary_location: bidding.primary_location.trim(),
        job_category_description: bidding.job_category_description.trim(),
      };

      for (const key of [
        "quantity_TON", "quantity_CY", "quantity_LF",
        "quantity_SY", "quantity_SF", "quantity_LBS", "quantity_EACH",
      ] as const) {
        payload[key] = Number(bidding[key]);
      }

      if (
        Number(bidding.unique_categories) > Number(bidding.unique_pay_items) ||
        Number(bidding.unique_units) > Number(bidding.unique_pay_items)
      ) {
        throw new Error("Categories and units cannot exceed the pay-item count.");
      }

      setBiddingResult(await api<BiddingResult>(
        "/bidding-predictions/predict", token, payload,
      ));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Prediction failed.");
    } finally {
      setBusy(false);
    }
  }

  if (!user) return null;

  return (
    <div className="pr-screen">
      <Sidebar role={user.role} />
      <div className="pr-main">
        <Topbar user={user} />

        <main className="pr-content">
          <header className="pr-heading">
            <div>
              <p className="pr-eyebrow">ARCHIFY / PROJECT INTELLIGENCE</p>
              <h1>Predictions & estimations.</h1>
              <p>
                Estimate construction cost, assess delay risk and
                calculate material requirements.
              </p>
            </div>
            <div className="pr-heading-icon">
              <BarChart3 size={30} />
            </div>
          </header>

          <div className="pr-intro">
            <FlaskConical size={19} />
            <p>
              These tools provide planning estimates. Experimental models
              are not verified for every location or project type.
              Review each result&apos;s method and limitations before use.
            </p>
          </div>

          <section className="pr-panel">
            <nav className="pr-tabs" aria-label="Prediction tools">
              {([
                ["residential", "Residential Cost"],
                ["delay", "Delay Risk"],
                ["materials", "Materials"],
                ["bidding", "Bidding"],
              ] as const).map(([value, label]) => (
                <button key={value} type="button"
                  className={tab === value ? "active" : ""}
                  onClick={() => switchTab(value)}>
                  {label}
                </button>
              ))}
            </nav>

            {error && (
              <div className="pr-error" role="alert">
                <AlertCircle size={17} />
                <span>{error}</span>
                <button type="button" aria-label="Dismiss error"
                  onClick={() => setError("")}>
                  <X size={17} />
                </button>
              </div>
            )}

            {tab === "residential" && (
              <div className="pr-workspace">
                <div className="pr-section-heading">
                  <Calculator size={23} />
                  <div>
                    <h2>Residential construction cost</h2>
                    <p>Rate-based estimate using values supplied by you.</p>
                  </div>
                </div>

                <form className="pr-form" onSubmit={submitResidential}>
                  <div className="pr-form-grid">
                    <Field label="City" value={residential.city}
                      placeholder="Enter construction city"
                      onChange={(value) => setResidential({ ...residential, city: value })} />
                    <Field label="Built-up area (sq ft)" type="number" min={0.01}
                      value={residential.built_up_area_sqft}
                      onChange={(value) => setResidential({ ...residential, built_up_area_sqft: value })} />
                    <Field label="Construction rate (INR per sq ft)" type="number" min={0.01}
                      value={residential.rate_per_sqft_inr}
                      onChange={(value) => setResidential({ ...residential, rate_per_sqft_inr: value })} />
                    <Field label="Number of floors" type="number" min={1} step="1"
                      value={residential.floors}
                      onChange={(value) => setResidential({ ...residential, floors: value })} />
                    <Field label="Contingency (%)" type="number" min={0} max={100}
                      value={residential.contingency_percent}
                      onChange={(value) => setResidential({ ...residential, contingency_percent: value })} />
                    <Field label="Additional costs (INR)" type="number" min={0}
                      value={residential.additional_cost_inr}
                      onChange={(value) => setResidential({ ...residential, additional_cost_inr: value })} />
                  </div>
                  <button className="pr-primary" type="submit" disabled={busy}>
                    {busy ? "Estimating..." : "Estimate construction cost"}
                    <ArrowUpRight size={16} />
                  </button>
                </form>

                {residentialResult && (
                  <div className="pr-result">
                    <p className="pr-eyebrow">ESTIMATED TOTAL COST</p>
                    <strong className="pr-result-value">
                      {currency(residentialResult.estimated_total_cost_inr)}
                    </strong>
                    <div className="pr-result-grid">
                      <div><span>Base construction cost</span>
                        <strong>{currency(residentialResult.base_construction_cost_inr)}</strong></div>
                      <div><span>Contingency</span>
                        <strong>{currency(residentialResult.contingency_amount_inr)}</strong></div>
                      <div><span>Additional cost</span>
                        <strong>{currency(residentialResult.additional_cost_inr)}</strong></div>
                      <div><span>Estimation method</span>
                        <strong>{readable(residentialResult.estimation_method)}</strong></div>
                      <div><span>Rate source</span>
                        <strong>{residentialResult.rate_source}</strong></div>
                    </div>
                    <ResultNotice status={residentialResult.model_status}
                      disclaimer={residentialResult.disclaimer} />
                  </div>
                )}
              </div>
            )}

            {tab === "delay" && (
              <div className="pr-workspace">
                <div className="pr-section-heading">
                  <BarChart3 size={23} />
                  <div>
                    <h2>Construction delay risk</h2>
                    <p>
                      Experimental model. Budget input is in million DZD,
                      not INR. Use the model&apos;s source units.
                    </p>
                  </div>
                </div>

                <form className="pr-form" onSubmit={submitDelay}>
                  <div className="pr-form-grid">
                    {([
                      ["Planned_Duration_Months", "Planned duration (months)", 1, undefined, "1"],
                      ["Project_Progress_Percent", "Project progress (%)", 0, 100, "any"],
                      ["Budget_Million_DZD", "Budget (million DZD)", 0, undefined, "any"],
                      ["Cost_Used_Percent", "Cost used (%)", 0, undefined, "any"],
                      ["Number_of_Workers", "Number of workers", 0, undefined, "1"],
                      ["Safety_Incidents", "Safety incidents", 0, undefined, "1"],
                    ] as const).map(([key, label, min, max, step]) => (
                      <Field key={key} label={label} type="number"
                        min={min} max={max} step={step} value={delay[key]}
                        onChange={(value) => setDelay({ ...delay, [key]: value })} />
                    ))}
                    {([
                      ["Project_Type", "Project type"],
                      ["Region", "Dataset region"],
                      ["Material_Availability", "Material availability"],
                      ["Equipment_Availability", "Equipment availability"],
                      ["Weather_Risk", "Weather risk"],
                      ["Supplier_Delay", "Supplier delay"],
                      ["Project_Complexity", "Project complexity"],
                    ] as const).map(([key, label]) => (
                      <Field key={key} label={label} value={delay[key]}
                        placeholder="Enter model category"
                        onChange={(value) => setDelay({ ...delay, [key]: value })} />
                    ))}
                  </div>
                  <p className="pr-hint">
                    Enter category values supported by the trained model.
                    Unrecognized categories may be rejected by inference.
                  </p>
                  <button className="pr-primary" disabled={busy} type="submit">
                    {busy ? "Predicting..." : "Predict delay risk"}
                    <ArrowUpRight size={16} />
                  </button>
                </form>

                {delayResult && (
                  <div className="pr-result">
                    <p className="pr-eyebrow">PREDICTED DELAY RISK</p>
                    <strong className="pr-result-value">
                      {readable(delayResult.delay_risk)}
                    </strong>
                    <div className="pr-result-grid">
                      <div><span>Risk percentage</span>
                        <strong>{numeric(delayResult.risk_percentage)}%</strong></div>
                      <div><span>Model</span>
                        <strong>{delayResult.model_name}</strong></div>
                      <div><span>Version</span>
                        <strong>{delayResult.model_version}</strong></div>
                    </div>
                    <ResultNotice status={delayResult.model_status}
                      disclaimer={delayResult.disclaimer} />
                  </div>
                )}
              </div>
            )}

            {tab === "materials" && (
              <div className="pr-workspace">
                <div className="pr-section-heading">
                  <Layers3 size={23} />
                  <div>
                    <h2>Material quantity estimation</h2>
                    <p>
                      Estimate material quantities using the
                      backend&apos;s supported building categories.
                    </p>
                  </div>
                  <button type="button" className="pr-text-button"
                    disabled={busy} onClick={() => void loadMaterialInfo()}>
                    <RefreshCw size={15} /> Reload options
                  </button>
                </div>

                {materialInfoError && (
                  <div className="pr-hint">
                    Model options unavailable: {materialInfoError}
                  </div>
                )}

                <form className="pr-form" onSubmit={submitMaterials}>
                  <div className="pr-form-grid">
                    <Field label="Total floor area (m²)" type="number"
                      min={0.01} value={materials.floor_area_m2}
                      onChange={(value) => setMaterials({ ...materials, floor_area_m2: value })} />

                    {([
                      ["building_function", "Building function", materialInfo?.supported_functions],
                      ["structure_type", "Structure type", materialInfo?.supported_structures],
                      ["region", "Region", materialInfo?.supported_regions],
                    ] as const).map(([key, label, options]) => (
                      <label key={key} className="pr-field">
                        <span>{label}</span>
                        {options && options.length > 0 ? (
                          <select required value={materials[key]}
                            onChange={(event) => setMaterials({
                              ...materials, [key]: event.target.value,
                            })}>
                            {options.map((value) => (
                              <option key={value} value={value}>{readable(value)}</option>
                            ))}
                          </select>
                        ) : (
                          <input required value={materials[key]}
                            placeholder="Enter supported value"
                            onChange={(event) => setMaterials({
                              ...materials, [key]: event.target.value,
                            })} />
                        )}
                      </label>
                    ))}
                  </div>
                  <button className="pr-primary" type="submit" disabled={busy}>
                    {busy ? "Estimating..." : "Estimate materials"}
                    <ArrowUpRight size={16} />
                  </button>
                </form>

                {materialInfo && (
                  <p className="pr-hint">
                    {materialInfo.model_name} · {materialInfo.estimation_method}
                    {" · "}{materialInfo.dataset_status}
                  </p>
                )}

                {materialResult && (
                  <div className="pr-result">
                    <p className="pr-eyebrow">ESTIMATED MATERIAL QUANTITIES</p>
                    <h3>{numeric(materialResult.floor_area_m2)} m²</h3>
                    <div className="pr-table-wrap">
                      <table className="pr-table">
                        <thead>
                          <tr>
                            <th>Material</th><th>P25 (kg)</th>
                            <th>P50 (kg)</th><th>P75 (kg)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {materialResult.estimates.map((item) => (
                            <tr key={item.material}>
                              <td>{readable(item.material)}</td>
                              <td>{numeric(item.quantity_p25_kg)}</td>
                              <td>{numeric(item.quantity_p50_kg)}</td>
                              <td>{numeric(item.quantity_p75_kg)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <p className="pr-hint">
                      P25, P50 and P75 are estimated material-quantity
                      percentiles, not guaranteed procurement amounts.
                    </p>
                    <ResultNotice status={materialResult.model_status}
                      disclaimer={materialResult.disclaimer} />
                  </div>
                )}
              </div>
            )}

            {tab === "bidding" && (
              <div className="pr-workspace">
                <div className="pr-section-heading">
                  <FlaskConical size={23} />
                  <div>
                    <h2>Experimental construction bidding</h2>
                    <p>
                      Intended for infrastructure contractor bids.
                      Currency and applicability to Indian residential
                      construction have not been independently verified.
                    </p>
                  </div>
                </div>

                <form className="pr-form" onSubmit={submitBidding}>
                  <div className="pr-form-grid">
                    {([
                      ["bid_year", "Bid year", 2000, 2100],
                      ["bid_month", "Bid month", 1, 12],
                      ["unique_pay_items", "Unique pay items", 1, undefined],
                      ["unique_categories", "Unique categories", 1, undefined],
                      ["unique_units", "Unique units", 1, undefined],
                    ] as const).map(([key, label, min, max]) => (
                      <Field key={key} label={label} type="number"
                        min={min} max={max} step="1" value={bidding[key]}
                        onChange={(value) => setBidding({ ...bidding, [key]: value })} />
                    ))}
                    {([
                      ["quantity_TON", "Quantity: TON"],
                      ["quantity_CY", "Quantity: CY"],
                      ["quantity_LF", "Quantity: LF"],
                      ["quantity_SY", "Quantity: SY"],
                      ["quantity_SF", "Quantity: SF"],
                      ["quantity_LBS", "Quantity: LBS"],
                      ["quantity_EACH", "Quantity: EACH"],
                    ] as const).map(([key, label]) => (
                      <Field key={key} label={label} type="number" min={0}
                        value={bidding[key]}
                        onChange={(value) => setBidding({ ...bidding, [key]: value })} />
                    ))}
                    <Field label="Primary location" value={bidding.primary_location}
                      onChange={(value) => setBidding({
                        ...bidding, primary_location: value,
                      })} />
                    <Field label="Job category description"
                      value={bidding.job_category_description}
                      onChange={(value) => setBidding({
                        ...bidding, job_category_description: value,
                      })} />
                  </div>
                  <button type="submit" className="pr-primary" disabled={busy}>
                    {busy ? "Predicting..." : "Estimate construction bid"}
                    <ArrowUpRight size={16} />
                  </button>
                </form>

                {biddingResult && (
                  <div className="pr-result">
                    <p className="pr-eyebrow">EXPERIMENTAL BID ESTIMATE</p>
                    <strong className="pr-result-value">
                      {numeric(biddingResult.estimated_bid)}
                      {" "}{biddingResult.currency}
                    </strong>
                    <div className="pr-result-grid">
                      <div><span>Model</span><strong>{biddingResult.model_name}</strong></div>
                      <div><span>Version</span><strong>{biddingResult.model_version}</strong></div>
                    </div>
                    <ResultNotice status={biddingResult.model_status}
                      disclaimer={biddingResult.disclaimer} />
                  </div>
                )}
              </div>
            )}
          </section>

          <footer className="pr-footer">
            <CheckCircle2 size={15} />
            All results are generated by the existing ARCHIFY backend.
            No sample predictions are displayed.
          </footer>
        </main>
      </div>
    </div>
  );
}
