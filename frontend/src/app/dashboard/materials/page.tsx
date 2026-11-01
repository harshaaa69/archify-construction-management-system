
"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowDownRight,
  Boxes,
  ClipboardList,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";

import Sidebar from "@/components/dashboard/sidebar";
import Topbar from "@/components/dashboard/topbar";
import { getProjects } from "@/lib/api";
import {
  clearSession,
  getAccessToken,
  getStoredUser,
} from "@/lib/auth-storage";
import type { User } from "@/types/auth";
import type { Project } from "@/types/project";

import "../dashboard.css";
import "./materials.css";

type StockStatus = "available" | "low_stock" | "out_of_stock";

type Material = {
  id: string;
  project_id: string;
  name: string;
  category: string | null;
  description: string | null;
  unit: string;
  quantity: string;
  minimum_quantity: string;
  unit_cost: string;
  supplier_name: string | null;
  status: StockStatus;
};

type Usage = {
  id: string;
  material_id: string;
  milestone_id: string | null;
  quantity_used: string;
  unit_cost: string;
  total_cost: string;
  usage_date: string;
  work_description: string;
  remarks: string | null;
  recorded_by: string;
};

type MaterialForm = {
  name: string;
  category: string;
  description: string;
  unit: string;
  quantity: string;
  minimum_quantity: string;
  unit_cost: string;
  supplier_name: string;
};

const emptyForm: MaterialForm = {
  name: "",
  category: "",
  description: "",
  unit: "",
  quantity: "0",
  minimum_quantity: "0",
  unit_cost: "0",
  supplier_name: "",
};

const currency = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);

const quantity = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(value);

const statusNames: Record<StockStatus, string> = {
  available: "In stock",
  low_stock: "Low stock",
  out_of_stock: "Out of stock",
};

function today() {
  const date = new Date();
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset)
    .toISOString()
    .slice(0, 10);
}

function errorMessage(data: unknown, fallback: string): string {
  if (!data || typeof data !== "object" || !("detail" in data)) {
    return fallback;
  }

  const detail = data.detail;

  if (typeof detail === "string") {
    return detail;
  }

  if (Array.isArray(detail)) {
    return detail
      .map((item: unknown) => {
        if (typeof item === "string") return item;

        if (
          item &&
          typeof item === "object" &&
          "msg" in item &&
          typeof item.msg === "string"
        ) {
          return item.msg;
        }

        return "Invalid request data";
      })
      .join("; ");
  }

  return fallback;
}

async function api<T>(
  path: string,
  token: string,
  options: RequestInit = {},
): Promise<T> {
  const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");

  if (!base) {
    throw new Error("NEXT_PUBLIC_API_URL is not configured");
  }

  let response: Response;

  try {
    response = await fetch(`${base}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    });
  } catch {
    throw new Error(
      "Cannot connect to the backend. Check that FastAPI is running.",
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      errorMessage(data, `Request failed (${response.status})`),
    );
  }

  return data as T;
}

export default function MaterialsPage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState("");
  const [materials, setMaterials] = useState<Material[]>([]);
  const [usage, setUsage] = useState<Usage[]>([]);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [stockFilter, setStockFilter] = useState<
    "all" | StockStatus
  >("all");
  const [activeTab, setActiveTab] = useState<
    "inventory" | "usage"
  >("inventory");

  const [materialModal, setMaterialModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<MaterialForm>(emptyForm);

  const [usageModal, setUsageModal] = useState(false);
  const [usageMaterialId, setUsageMaterialId] = useState("");
  const [usedQuantity, setUsedQuantity] = useState("");
  const [usageDate, setUsageDate] = useState(today);
  const [workDescription, setWorkDescription] = useState("");
  const [remarks, setRemarks] = useState("");

  const canManage =
    user?.role === "admin" ||
    user?.role === "civil_engineer" ||
    user?.role === "contractor";

  const canDelete =
    user?.role === "admin" ||
    user?.role === "civil_engineer";

  const selectedProject = projects.find(
    (project) => project.id === projectId,
  );

  useEffect(() => {
    let active = true;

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

      try {
        const data = await getProjects(token);

        if (!active) return;

        setProjects(data);
        setProjectId(data[0]?.id ?? "");
      } catch (reason) {
        if (active) {
          setError(
            reason instanceof Error
              ? reason.message
              : "Unable to load projects",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void initialize();

    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    if (!projectId) {
      return;
    }

    let active = true;
    const token = getAccessToken();

    if (!token) return;

    async function loadData() {
      setLoading(true);
      setError("");

      try {
        const [stock, history] = await Promise.all([
          api<Material[]>(
            `/projects/${projectId}/materials`,
            token!,
          ),
          api<Usage[]>(
            `/projects/${projectId}/material-usage`,
            token!,
          ),
        ]);

        if (!active) return;

        setMaterials(stock);
        setUsage(history);
      } catch (reason) {
        if (active) {
          setError(
            reason instanceof Error
              ? reason.message
              : "Unable to load material information",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadData();

    return () => {
      active = false;
    };
  }, [projectId]);

  async function refresh() {
    const token = getAccessToken();

    if (!token || !projectId) return;

    const [stock, history] = await Promise.all([
      api<Material[]>(`/projects/${projectId}/materials`, token),
      api<Usage[]>(`/projects/${projectId}/material-usage`, token),
    ]);

    setMaterials(stock);
    setUsage(history);
  }

  const visibleMaterials = useMemo(() => {
    const query = search.trim().toLowerCase();

    return materials.filter((material) => {
      const matchesText = [
        material.name,
        material.category,
        material.supplier_name,
      ].some((value) => value?.toLowerCase().includes(query));

      const matchesStatus =
        stockFilter === "all" ||
        material.status === stockFilter;

      return matchesText && matchesStatus;
    });
  }, [materials, search, stockFilter]);

  const stockValue = materials.reduce(
    (total, material) =>
      total +
      Number(material.quantity) * Number(material.unit_cost),
    0,
  );

  const usageCost = usage.reduce(
    (total, record) => total + Number(record.total_cost),
    0,
  );

  const stockAlerts = materials.filter(
    (material) => material.status !== "available",
  ).length;

  function updateField(field: keyof MaterialForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function addMaterial() {
    setEditingId(null);
    setForm({ ...emptyForm });
    setError("");
    setSuccess("");
    setMaterialModal(true);
  }

  function editMaterial(material: Material) {
    setEditingId(material.id);

    setForm({
      name: material.name,
      category: material.category ?? "",
      description: material.description ?? "",
      unit: material.unit,
      quantity: material.quantity,
      minimum_quantity: material.minimum_quantity,
      unit_cost: material.unit_cost,
      supplier_name: material.supplier_name ?? "",
    });

    setError("");
    setSuccess("");
    setMaterialModal(true);
  }

  async function saveMaterial(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const token = getAccessToken();

    if (!token || !projectId || !canManage) return;

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      const payload = {
        name: form.name.trim(),
        category: form.category.trim() || null,
        description: form.description.trim() || null,
        unit: form.unit.trim(),
        quantity: Number(form.quantity),
        minimum_quantity: Number(form.minimum_quantity),
        unit_cost: Number(form.unit_cost),
        supplier_name: form.supplier_name.trim() || null,
      };

      if (editingId) {
        await api(
          `/projects/${projectId}/materials/${editingId}`,
          token,
          {
            method: "PATCH",
            body: JSON.stringify(payload),
          },
        );
      } else {
        await api(`/projects/${projectId}/materials`, token, {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      await refresh();
      setMaterialModal(false);
      setSuccess(
        editingId ? "Material updated." : "Material added.",
      );
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to save material",
      );
    } finally {
      setBusy(false);
    }
  }

  function openUsage(material: Material) {
    setUsageMaterialId(material.id);
    setUsedQuantity("");
    setUsageDate(today());
    setWorkDescription("");
    setRemarks("");
    setError("");
    setSuccess("");
    setUsageModal(true);
  }

  async function recordUsage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const token = getAccessToken();
    const material = materials.find(
      (item) => item.id === usageMaterialId,
    );

    if (!token || !projectId || !canManage) return;

    if (
      !material ||
      Number(usedQuantity) <= 0 ||
      Number(usedQuantity) > Number(material.quantity)
    ) {
      setError("Quantity must not exceed available stock.");
      return;
    }

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      await api(`/projects/${projectId}/material-usage`, token, {
        method: "POST",
        body: JSON.stringify({
          material_id: usageMaterialId,
          milestone_id: null,
          quantity_used: Number(usedQuantity),
          usage_date: usageDate,
          work_description: workDescription.trim(),
          remarks: remarks.trim() || null,
        }),
      });

      await refresh();
      setUsageModal(false);
      setSuccess("Usage recorded and stock updated.");
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to record usage",
      );
    } finally {
      setBusy(false);
    }
  }

  async function deleteMaterial(material: Material) {
    if (!canDelete) return;

    if (
      !window.confirm(
        `Delete "${material.name}"? Materials with usage records cannot be deleted.`,
      )
    ) {
      return;
    }

    const token = getAccessToken();
    if (!token) return;

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      await api(
        `/projects/${projectId}/materials/${material.id}`,
        token,
        { method: "DELETE" },
      );

      await refresh();
      setSuccess("Material deleted.");
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to delete material",
      );
    } finally {
      setBusy(false);
    }
  }

  async function deleteUsage(record: Usage) {
    if (!canDelete) return;

    if (
      !window.confirm(
        "Delete this usage record? The quantity will be restored to stock.",
      )
    ) {
      return;
    }

    const token = getAccessToken();
    if (!token) return;

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      await api(
        `/projects/${projectId}/material-usage/${record.id}`,
        token,
        { method: "DELETE" },
      );

      await refresh();
      setSuccess("Usage deleted and stock restored.");
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to delete usage",
      );
    } finally {
      setBusy(false);
    }
  }

  if (!user) return null;

  return (
    <div className="materials-screen">
      <Sidebar role={user.role} />

      <div className="materials-main">
        <Topbar user={user} />

        <main className="materials-content">
          <header className="materials-header">
            <div>
              <p className="materials-eyebrow">
                PROJECT OPERATIONS / INVENTORY
              </p>

              <h1>Material management.</h1>

              <p>
                Track construction supplies, inventory and usage.
              </p>
            </div>

            <div className="materials-header-actions">
              <button
                className="materials-secondary"
                disabled={!projectId || busy}
                onClick={() => {
                  setError("");
                  void refresh().catch((reason) =>
                    setError(
                      reason instanceof Error
                        ? reason.message
                        : "Refresh failed",
                    ),
                  );
                }}
              >
                <RefreshCw size={16} />
                Refresh
              </button>

              {canManage && projectId && (
                <button
                  className="materials-primary"
                  onClick={addMaterial}
                >
                  <Plus size={17} />
                  Add material
                </button>
              )}
            </div>
          </header>

          <section className="materials-project-bar">
            <div>
              <label htmlFor="material-project">
                CURRENT PROJECT
              </label>

              <select
                id="material-project"
                value={projectId}
                onChange={(event) => {
                  setProjectId(event.target.value);
                  setMaterials([]);
                  setUsage([]);
                  setError("");
                  setSuccess("");
                }}
              >
                {projects.length === 0 && (
                  <option value="">No projects available</option>
                )}

                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </div>

            {selectedProject && (
              <Link
                href={`/dashboard/projects/${projectId}`}
                className="materials-project-link"
              >
                View project details
              </Link>
            )}
          </section>

          {error && (
            <div className="materials-alert error" role="alert">
              <AlertTriangle size={18} />
              <span>{error}</span>
              <button
                aria-label="Dismiss error"
                onClick={() => setError("")}
              >
                <X size={16} />
              </button>
            </div>
          )}

          {success && (
            <div className="materials-alert success" role="status">
              <span>{success}</span>
              <button
                aria-label="Dismiss message"
                onClick={() => setSuccess("")}
              >
                <X size={16} />
              </button>
            </div>
          )}

          {loading ? (
            <div className="materials-empty">
              Loading material information...
            </div>
          ) : !projectId ? (
            <div className="materials-empty">
              No accessible projects found.
            </div>
          ) : (
            <>
              <div className="materials-stats">
                <div className="materials-stat">
                  <span>Total materials</span>
                  <strong>{materials.length}</strong>
                  <small>
                    <Boxes size={15} />
                    Registered inventory items
                  </small>
                </div>

                <div className="materials-stat">
                  <span>Current stock value</span>
                  <strong>{currency(stockValue)}</strong>
                  <small>Quantity × unit cost</small>
                </div>

                <div className="materials-stat warning">
                  <span>Stock alerts</span>
                  <strong>{stockAlerts}</strong>
                  <small>
                    <AlertTriangle size={15} />
                    Low or out of stock
                  </small>
                </div>

                <div className="materials-stat">
                  <span>Recorded usage cost</span>
                  <strong>{currency(usageCost)}</strong>
                  <small>
                    <ArrowDownRight size={15} />
                    Total usage expenditure
                  </small>
                </div>
              </div>

              <section className="materials-panel">
                <div className="materials-tabs">
                  <button
                    className={
                      activeTab === "inventory" ? "active" : ""
                    }
                    onClick={() => setActiveTab("inventory")}
                  >
                    <Boxes size={17} />
                    Inventory
                  </button>

                  <button
                    className={activeTab === "usage" ? "active" : ""}
                    onClick={() => setActiveTab("usage")}
                  >
                    <ClipboardList size={17} />
                    Usage history
                  </button>
                </div>

                {activeTab === "inventory" ? (
                  <>
                    <div className="materials-toolbar">
                      <div className="materials-search">
                        <Search size={17} />
                        <input
                          aria-label="Search materials"
                          placeholder="Search materials or suppliers"
                          value={search}
                          onChange={(event) =>
                            setSearch(event.target.value)
                          }
                        />
                      </div>

                      <select
                        aria-label="Filter stock level"
                        value={stockFilter}
                        onChange={(event) =>
                          setStockFilter(
                            event.target.value as
                              | "all"
                              | StockStatus,
                          )
                        }
                      >
                        <option value="all">All stock levels</option>
                        <option value="available">In stock</option>
                        <option value="low_stock">Low stock</option>
                        <option value="out_of_stock">
                          Out of stock
                        </option>
                      </select>
                    </div>

                    {visibleMaterials.length === 0 ? (
                      <div className="materials-empty">
                        {materials.length
                          ? "No materials match your search."
                          : "No materials yet. Add your first material."}
                      </div>
                    ) : (
                      <div className="materials-table-wrap">
                        <table className="materials-table">
                          <thead>
                            <tr>
                              <th>Material</th>
                              <th>Available</th>
                              <th>Minimum</th>
                              <th>Unit cost</th>
                              <th>Stock value</th>
                              <th>Status</th>
                              <th>Actions</th>
                            </tr>
                          </thead>

                          <tbody>
                            {visibleMaterials.map((material) => (
                              <tr key={material.id}>
                                <td>
                                  <strong>{material.name}</strong>
                                  <span>
                                    {[
                                      material.category,
                                      material.supplier_name,
                                    ]
                                      .filter(Boolean)
                                      .join(" · ") ||
                                      "Uncategorised"}
                                  </span>
                                </td>

                                <td>
                                  {quantity(
                                    Number(material.quantity),
                                  )}{" "}
                                  {material.unit}
                                </td>

                                <td>
                                  {quantity(
                                    Number(
                                      material.minimum_quantity,
                                    ),
                                  )}{" "}
                                  {material.unit}
                                </td>

                                <td>
                                  {currency(
                                    Number(material.unit_cost),
                                  )}
                                </td>

                                <td>
                                  {currency(
                                    Number(material.quantity) *
                                      Number(material.unit_cost),
                                  )}
                                </td>

                                <td>
                                  <span
                                    className={`materials-status ${material.status}`}
                                  >
                                    {statusNames[material.status]}
                                  </span>
                                </td>

                                <td>
                                  <div className="materials-row-actions">
                                    {canManage && (
                                      <>
                                        <button
                                          title="Record usage"
                                          disabled={
                                            busy ||
                                            Number(
                                              material.quantity,
                                            ) <= 0
                                          }
                                          onClick={() =>
                                            openUsage(material)
                                          }
                                        >
                                          <ArrowDownRight size={17} />
                                        </button>

                                        <button
                                          title="Edit material"
                                          disabled={busy}
                                          onClick={() =>
                                            editMaterial(material)
                                          }
                                        >
                                          <Pencil size={16} />
                                        </button>
                                      </>
                                    )}

                                    {canDelete && (
                                      <button
                                        title="Delete material"
                                        disabled={busy}
                                        onClick={() =>
                                          void deleteMaterial(
                                            material,
                                          )
                                        }
                                      >
                                        <Trash2 size={16} />
                                      </button>
                                    )}

                                    {!canManage && "View only"}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    {usage.length === 0 ? (
                      <div className="materials-empty">
                        No material usage has been recorded.
                      </div>
                    ) : (
                      <div className="materials-table-wrap">
                        <table className="materials-table">
                          <thead>
                            <tr>
                              <th>Date</th>
                              <th>Material</th>
                              <th>Work</th>
                              <th>Quantity</th>
                              <th>Cost</th>
                              <th>Actions</th>
                            </tr>
                          </thead>

                          <tbody>
                            {[...usage]
                              .sort((a, b) =>
                                b.usage_date.localeCompare(
                                  a.usage_date,
                                ),
                              )
                              .map((record) => {
                                const material = materials.find(
                                  (item) =>
                                    item.id ===
                                    record.material_id,
                                );

                                return (
                                  <tr key={record.id}>
                                    <td>{record.usage_date}</td>
                                    <td>
                                      <strong>
                                        {material?.name ||
                                          "Material"}
                                      </strong>
                                    </td>
                                    <td>
                                      <strong>
                                        {record.work_description}
                                      </strong>
                                      {record.remarks && (
                                        <span>
                                          {record.remarks}
                                        </span>
                                      )}
                                    </td>
                                    <td>
                                      {quantity(
                                        Number(
                                          record.quantity_used,
                                        ),
                                      )}{" "}
                                      {material?.unit || ""}
                                    </td>
                                    <td>
                                      {currency(
                                        Number(record.total_cost),
                                      )}
                                    </td>
                                    <td>
                                      {canDelete ? (
                                        <button
                                          className="materials-text-button"
                                          disabled={busy}
                                          onClick={() =>
                                            void deleteUsage(
                                              record,
                                            )
                                          }
                                        >
                                          Delete
                                        </button>
                                      ) : (
                                        "View only"
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </>
                )}
              </section>
            </>
          )}
        </main>
      </div>

      {materialModal && (
        <div className="materials-overlay">
          <section
            className="materials-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="material-modal-title"
          >
            <div className="materials-modal-header">
              <div>
                <p className="materials-eyebrow">
                  INVENTORY DETAILS
                </p>
                <h2 id="material-modal-title">
                  {editingId ? "Edit material" : "Add material"}
                </h2>
              </div>

              <button
                aria-label="Close"
                disabled={busy}
                onClick={() => setMaterialModal(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form
              className="materials-form"
              onSubmit={saveMaterial}
            >
              <div className="materials-field">
                <label>Material name *</label>
                <input
                  required
                  minLength={2}
                  maxLength={150}
                  value={form.name}
                  onChange={(event) =>
                    updateField("name", event.target.value)
                  }
                  placeholder="Cement"
                />
              </div>

              <div className="materials-form-grid">
                <div className="materials-field">
                  <label>Category</label>
                  <input
                    maxLength={100}
                    value={form.category}
                    onChange={(event) =>
                      updateField(
                        "category",
                        event.target.value,
                      )
                    }
                    placeholder="Construction supplies"
                  />
                </div>

                <div className="materials-field">
                  <label>Unit *</label>
                  <input
                    required
                    maxLength={50}
                    value={form.unit}
                    onChange={(event) =>
                      updateField("unit", event.target.value)
                    }
                    placeholder="Bags, kg, m³"
                  />
                </div>
              </div>

              <div className="materials-form-grid">
                <div className="materials-field">
                  <label>Available quantity *</label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.quantity}
                    onChange={(event) =>
                      updateField(
                        "quantity",
                        event.target.value,
                      )
                    }
                  />
                </div>

                <div className="materials-field">
                  <label>Minimum quantity *</label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.minimum_quantity}
                    onChange={(event) =>
                      updateField(
                        "minimum_quantity",
                        event.target.value,
                      )
                    }
                  />
                </div>
              </div>

              <div className="materials-form-grid">
                <div className="materials-field">
                  <label>Unit cost (₹) *</label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.unit_cost}
                    onChange={(event) =>
                      updateField(
                        "unit_cost",
                        event.target.value,
                      )
                    }
                  />
                </div>

                <div className="materials-field">
                  <label>Supplier</label>
                  <input
                    maxLength={150}
                    value={form.supplier_name}
                    onChange={(event) =>
                      updateField(
                        "supplier_name",
                        event.target.value,
                      )
                    }
                    placeholder="Supplier name"
                  />
                </div>
              </div>

              <div className="materials-field">
                <label>Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(event) =>
                    updateField(
                      "description",
                      event.target.value,
                    )
                  }
                  placeholder="Optional details"
                />
              </div>

              {error && (
                <p className="materials-form-error">{error}</p>
              )}

              <div className="materials-form-actions">
                <button
                  type="button"
                  className="materials-secondary"
                  disabled={busy}
                  onClick={() => setMaterialModal(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="materials-primary"
                  disabled={busy}
                >
                  {busy
                    ? "Saving..."
                    : editingId
                      ? "Save changes"
                      : "Add material"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {usageModal && (
        <div className="materials-overlay">
          <section
            className="materials-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="usage-modal-title"
          >
            <div className="materials-modal-header">
              <div>
                <p className="materials-eyebrow">
                  STOCK MOVEMENT
                </p>
                <h2 id="usage-modal-title">
                  Record material usage
                </h2>
              </div>

              <button
                aria-label="Close"
                disabled={busy}
                onClick={() => setUsageModal(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form
              className="materials-form"
              onSubmit={recordUsage}
            >
              <div className="materials-field">
                <label>Material</label>
                <select
                  value={usageMaterialId}
                  required
                  onChange={(event) =>
                    setUsageMaterialId(event.target.value)
                  }
                >
                  {materials.map((material) => (
                    <option
                      key={material.id}
                      value={material.id}
                    >
                      {material.name} (
                      {quantity(Number(material.quantity))}{" "}
                      {material.unit} available)
                    </option>
                  ))}
                </select>
              </div>

              <div className="materials-form-grid">
                <div className="materials-field">
                  <label>Quantity used *</label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    max={
                      materials.find(
                        (item) =>
                          item.id === usageMaterialId,
                      )?.quantity
                    }
                    value={usedQuantity}
                    onChange={(event) =>
                      setUsedQuantity(event.target.value)
                    }
                  />
                </div>

                <div className="materials-field">
                  <label>Usage date *</label>
                  <input
                    type="date"
                    required
                    max={today()}
                    value={usageDate}
                    onChange={(event) =>
                      setUsageDate(event.target.value)
                    }
                  />
                </div>
              </div>

              <div className="materials-field">
                <label>Work description *</label>
                <input
                  required
                  minLength={2}
                  maxLength={200}
                  value={workDescription}
                  onChange={(event) =>
                    setWorkDescription(event.target.value)
                  }
                  placeholder="Foundation concrete work"
                />
              </div>

              <div className="materials-field">
                <label>Remarks</label>
                <textarea
                  rows={2}
                  value={remarks}
                  onChange={(event) =>
                    setRemarks(event.target.value)
                  }
                  placeholder="Optional notes"
                />
              </div>

              <p className="materials-help">
                Recording usage deducts the quantity from
                inventory. The backend calculates the cost.
              </p>

              {error && (
                <p className="materials-form-error">{error}</p>
              )}

              <div className="materials-form-actions">
                <button
                  type="button"
                  className="materials-secondary"
                  disabled={busy}
                  onClick={() => setUsageModal(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="materials-primary"
                  disabled={busy}
                >
                  {busy ? "Recording..." : "Record usage"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
