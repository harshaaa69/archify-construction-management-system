
"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  CreditCard,
  IndianRupee,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Wallet,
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
import "./payments.css";

type WageStatus = "pending" | "partially_paid" | "paid";

type Worker = {
  id: string;
  full_name: string;
  worker_type: string;
  daily_wage: string;
  status: "active" | "inactive";
};

type Wage = {
  id: string;
  worker_id: string;
  period_start: string;
  period_end: string;
  total_work_units: string;
  daily_wage: string;
  gross_wage: string;
  amount_paid: string;
  balance_amount: string;
  status: WageStatus;
  payment_date: string | null;
  remarks: string | null;
};

type PaymentForm = {
  worker_id: string;
  period_start: string;
  period_end: string;
  amount_paid: string;
  payment_date: string;
  remarks: string;
};

const formatMoney = (value: string | number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value));

function localDate() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}

function initialForm(): PaymentForm {
  const date = localDate();

  return {
    worker_id: "",
    period_start: `${date.slice(0, 7)}-01`,
    period_end: date,
    amount_paid: "0",
    payment_date: "",
    remarks: "",
  };
}

function getError(data: unknown, fallback: string) {
  if (!data || typeof data !== "object" || !("detail" in data)) {
    return fallback;
  }

  const detail = data.detail;

  if (typeof detail === "string") return detail;

  if (Array.isArray(detail)) {
    return detail
      .map((item: unknown) => {
        if (item && typeof item === "object" && "msg" in item) {
          return String(item.msg);
        }
        return "Invalid request";
      })
      .join("; ");
  }

  return fallback;
}

async function api<T>(
  endpoint: string,
  token: string,
  options: RequestInit = {},
): Promise<T> {
  const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");

  if (!base) {
    throw new Error("NEXT_PUBLIC_API_URL is not configured");
  }

  let response: Response;

  try {
    response = await fetch(`${base}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    });
  } catch {
    throw new Error("Unable to connect to FastAPI. Check the backend server.");
  }

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(getError(data, `Request failed (${response.status})`));
  }

  return data as T;
}

export default function PaymentsPage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState("");
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [wages, setWages] = useState<Wage[]>([]);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | WageStatus>("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PaymentForm>(initialForm);

  const canManage =
    user?.role === "admin" ||
    user?.role === "civil_engineer" ||
    user?.role === "contractor";

  const fetchRecords = useCallback(async (id: string, token: string) => {
    const [workerData, wageData] = await Promise.all([
      api<Worker[]>(`/projects/${id}/workers`, token),
      api<Wage[]>(`/projects/${id}/wages`, token),
    ]);

    return { workerData, wageData };
  }, []);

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

        if (data.length === 0) setLoading(false);
      } catch (reason) {
        if (!active) return;

        setError(
          reason instanceof Error ? reason.message : "Unable to load projects",
        );
        setLoading(false);
      }
    }

    void initialize();

    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    if (!projectId) return;

    let active = true;
    const token = getAccessToken();

    if (!token) return;

    async function load() {
      try {
        const data = await fetchRecords(projectId, token!);
        if (!active) return;

        setWorkers(data.workerData);
        setWages(data.wageData);
        setError("");
      } catch (reason) {
        if (active) {
          setError(
            reason instanceof Error ? reason.message : "Unable to load wages",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [projectId, fetchRecords]);

  async function refresh() {
    const token = getAccessToken();
    if (!token || !projectId) return;

    const data = await fetchRecords(projectId, token);

    setWorkers(data.workerData);
    setWages(data.wageData);
  }

  const totals = useMemo(
    () =>
      wages.reduce(
        (result, wage) => ({
          gross: result.gross + Number(wage.gross_wage),
          paid: result.paid + Number(wage.amount_paid),
          balance: result.balance + Number(wage.balance_amount),
        }),
        { gross: 0, paid: 0, balance: 0 },
      ),
    [wages],
  );

  const filteredWages = useMemo(() => {
    const query = search.trim().toLowerCase();

    return wages
      .filter((wage) => {
        const name =
          workers.find((worker) => worker.id === wage.worker_id)?.full_name ??
          "";

        const matchesSearch = name.toLowerCase().includes(query);
        const matchesStatus = filter === "all" || wage.status === filter;

        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => b.period_end.localeCompare(a.period_end));
  }, [wages, workers, search, filter]);

  function workerName(id: string) {
    return workers.find((worker) => worker.id === id)?.full_name ?? "Worker";
  }

  function openCreate() {
    const next = initialForm();
    next.worker_id = workers[0]?.id ?? "";

    setEditingId(null);
    setForm(next);
    setError("");
    setSuccess("");
    setModalOpen(true);
  }

  function openEdit(wage: Wage) {
    setEditingId(wage.id);
    setForm({
      worker_id: wage.worker_id,
      period_start: wage.period_start,
      period_end: wage.period_end,
      amount_paid: wage.amount_paid,
      payment_date: wage.payment_date ?? "",
      remarks: wage.remarks ?? "",
    });

    setError("");
    setSuccess("");
    setModalOpen(true);
  }

  function updateForm(field: keyof PaymentForm, value: string) {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const token = getAccessToken();
    if (!token || !projectId || !canManage) return;

    if (form.period_end < form.period_start) {
      setError("Period end must not be earlier than period start.");
      return;
    }

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      const amount = Number(form.amount_paid);

      const payload = editingId
        ? {
            amount_paid: amount,
            payment_date: form.payment_date || null,
            remarks: form.remarks.trim() || null,
          }
        : {
            worker_id: form.worker_id,
            period_start: form.period_start,
            period_end: form.period_end,
            amount_paid: amount,
            payment_date: form.payment_date || null,
            remarks: form.remarks.trim() || null,
          };

      await api(
        editingId
          ? `/projects/${projectId}/wages/${editingId}`
          : `/projects/${projectId}/wages`,
        token,
        {
          method: editingId ? "PATCH" : "POST",
          body: JSON.stringify(payload),
        },
      );

      await refresh();
      setModalOpen(false);
      setSuccess(
        editingId ? "Payment record updated." : "Wage record generated.",
      );
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Unable to save payment",
      );
    } finally {
      setBusy(false);
    }
  }

  const selectedWage = wages.find((wage) => wage.id === editingId);

  if (!user) return null;

  return (
    <div className="pay-screen">
      <Sidebar role={user.role} />

      <div className="pay-main">
        <Topbar user={user} />

        <main className="pay-content">
          <header className="pay-heading">
            <div>
              <p className="pay-eyebrow">PROJECT OPERATIONS / FINANCE</p>
              <h1>Payments & wages.</h1>
              <p>Manage worker wages, payments and outstanding balances.</p>
            </div>

            <div className="pay-heading-actions">
              <button
                type="button"
                className="pay-secondary"
                disabled={!projectId || busy}
                onClick={() => {
                  setError("");
                  void refresh().catch((reason) =>
                    setError(
                      reason instanceof Error
                        ? reason.message
                        : "Unable to refresh payments",
                    ),
                  );
                }}
              >
                <RefreshCw size={16} /> Refresh
              </button>

              {canManage && projectId && workers.length > 0 && (
                <button
                  type="button"
                  className="pay-primary"
                  onClick={openCreate}
                >
                  <Plus size={17} /> Generate wages
                </button>
              )}
            </div>
          </header>

          <section className="pay-project">
            <div>
              <label htmlFor="pay-project-select">CURRENT PROJECT</label>
              <select
                id="pay-project-select"
                value={projectId}
                onChange={(event) => {
                  setProjectId(event.target.value);
                  setWorkers([]);
                  setWages([]);
                  setLoading(true);
                  setError("");
                  setSuccess("");
                }}
              >
                {projects.length === 0 && (
                  <option value="">No projects available</option>
                )}

                {projects.map((project) => (
                  <option value={project.id} key={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </div>

            {projectId && (
              <Link href={`/dashboard/projects/${projectId}`}>
                Project details <ArrowUpRight size={15} />
              </Link>
            )}
          </section>

          {error && (
            <div className="pay-alert pay-error" role="alert">
              <AlertCircle size={17} />
              <span>{error}</span>
              <button
                type="button"
                aria-label="Dismiss error"
                onClick={() => setError("")}
              >
                <X size={17} />
              </button>
            </div>
          )}

          {success && (
            <div className="pay-alert pay-success" role="status">
              <CheckCircle2 size={17} />
              <span>{success}</span>
              <button
                type="button"
                aria-label="Dismiss message"
                onClick={() => setSuccess("")}
              >
                <X size={17} />
              </button>
            </div>
          )}

          {loading ? (
            <div className="pay-empty">Loading payment records...</div>
          ) : !projectId ? (
            <div className="pay-empty">No accessible projects found.</div>
          ) : (
            <>
              <div className="pay-stats">
                <div className="pay-stat">
                  <span>Total gross wages</span>
                  <strong>{formatMoney(totals.gross)}</strong>
                  <small><IndianRupee size={15} /> Recorded wage obligations</small>
                </div>

                <div className="pay-stat">
                  <span>Total amount paid</span>
                  <strong>{formatMoney(totals.paid)}</strong>
                  <small><CheckCircle2 size={15} /> Payments recorded</small>
                </div>

                <div className="pay-stat pay-highlight">
                  <span>Outstanding balance</span>
                  <strong>{formatMoney(totals.balance)}</strong>
                  <small><Wallet size={15} /> Remaining payable</small>
                </div>

                <div className="pay-stat">
                  <span>Payment records</span>
                  <strong>{wages.length}</strong>
                  <small><CreditCard size={15} /> Generated wage periods</small>
                </div>
              </div>

              <section className="pay-panel">
                <div className="pay-panel-head">
                  <div>
                    <p className="pay-eyebrow">PAYMENT REGISTER</p>
                    <h2>Wage records</h2>
                    <p>Review calculated wages and payment status by worker.</p>
                  </div>

                  <Link href="/dashboard/workers">
                    Manage workforce <ArrowUpRight size={15} />
                  </Link>
                </div>

                <div className="pay-toolbar">
                  <div className="pay-search">
                    <Search size={17} />
                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search worker"
                      aria-label="Search worker payments"
                    />
                  </div>

                  <select
                    aria-label="Filter payment status"
                    value={filter}
                    onChange={(event) =>
                      setFilter(event.target.value as "all" | WageStatus)
                    }
                  >
                    <option value="all">All payments</option>
                    <option value="pending">Pending</option>
                    <option value="partially_paid">Partially paid</option>
                    <option value="paid">Paid</option>
                  </select>
                </div>

                {filteredWages.length === 0 ? (
                  <div className="pay-empty">
                    {wages.length
                      ? "No payments match your filters."
                      : "No wage records yet. Generate wages after recording attendance."}
                  </div>
                ) : (
                  <div className="pay-table-wrap">
                    <table className="pay-table">
                      <thead>
                        <tr>
                          <th>Worker</th>
                          <th>Wage period</th>
                          <th>Work units</th>
                          <th>Gross wage</th>
                          <th>Paid</th>
                          <th>Balance</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>

                      <tbody>
                        {filteredWages.map((wage) => (
                          <tr key={wage.id}>
                            <td><strong>{workerName(wage.worker_id)}</strong></td>
                            <td>
                              {wage.period_start}
                              <small>to {wage.period_end}</small>
                            </td>
                            <td>{wage.total_work_units}</td>
                            <td>{formatMoney(wage.gross_wage)}</td>
                            <td>{formatMoney(wage.amount_paid)}</td>
                            <td>{formatMoney(wage.balance_amount)}</td>
                            <td>
                              <span className={`pay-status ${wage.status}`}>
                                {wage.status === "partially_paid"
                                  ? "Partially paid"
                                  : wage.status === "paid"
                                    ? "Paid"
                                    : "Pending"}
                              </span>
                            </td>
                            <td>
                              {canManage ? (
                                <button
                                  type="button"
                                  className="pay-edit"
                                  disabled={busy}
                                  onClick={() => openEdit(wage)}
                                >
                                  <Pencil size={15} /> Update
                                </button>
                              ) : (
                                <span className="pay-readonly">View only</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}
        </main>
      </div>

      {modalOpen && (
        <div className="pay-overlay">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="pay-modal-title"
            className="pay-modal"
          >
            <div className="pay-modal-header">
              <div>
                <p className="pay-eyebrow">WAGE MANAGEMENT</p>
                <h2 id="pay-modal-title">
                  {editingId ? "Update wage payment" : "Generate wage record"}
                </h2>
              </div>

              <button
                type="button"
                aria-label="Close dialog"
                disabled={busy}
                onClick={() => setModalOpen(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form className="pay-form" onSubmit={handleSubmit}>
              {!editingId ? (
                <>
                  <label>
                    Worker
                    <select
                      required
                      value={form.worker_id}
                      onChange={(event) =>
                        updateForm("worker_id", event.target.value)
                      }
                    >
                      <option value="">Select worker</option>
                      {workers.map((worker) => (
                        <option key={worker.id} value={worker.id}>
                          {worker.full_name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="pay-form-grid">
                    <label>
                      Period start
                      <input
                        type="date"
                        required
                        value={form.period_start}
                        onChange={(event) =>
                          updateForm("period_start", event.target.value)
                        }
                      />
                    </label>

                    <label>
                      Period end
                      <input
                        type="date"
                        required
                        min={form.period_start}
                        value={form.period_end}
                        onChange={(event) =>
                          updateForm("period_end", event.target.value)
                        }
                      />
                    </label>
                  </div>
                </>
              ) : (
                <div className="pay-info">
                  <strong>{workerName(form.worker_id)}</strong>
                  <span>
                    {form.period_start} to {form.period_end}
                  </span>
                  <span>
                    Gross wage: {formatMoney(selectedWage?.gross_wage ?? 0)}
                  </span>
                </div>
              )}

              <div className="pay-form-grid">
                <label>
                  Total amount paid (₹)
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    max={editingId ? selectedWage?.gross_wage : undefined}
                    value={form.amount_paid}
                    onChange={(event) =>
                      updateForm("amount_paid", event.target.value)
                    }
                  />
                </label>

                <label>
                  Payment date
                  <input
                    type="date"
                    max={localDate()}
                    value={form.payment_date}
                    onChange={(event) =>
                      updateForm("payment_date", event.target.value)
                    }
                  />
                </label>
              </div>

              <label>
                Remarks
                <textarea
                  rows={3}
                  value={form.remarks}
                  onChange={(event) =>
                    updateForm("remarks", event.target.value)
                  }
                  placeholder="Optional payment notes"
                />
              </label>

              <p className="pay-info">
                Gross wages are calculated by FastAPI from attendance work
                units and the worker&apos;s daily wage. When updating, enter
                the cumulative amount paid, including previous payments.
              </p>

              {error && <p className="pay-form-error">{error}</p>}

              <div className="pay-form-actions">
                <button
                  type="button"
                  className="pay-secondary"
                  disabled={busy}
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="pay-primary" disabled={busy}>
                  {busy
                    ? "Saving..."
                    : editingId
                      ? "Save payment"
                      : "Generate wages"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
