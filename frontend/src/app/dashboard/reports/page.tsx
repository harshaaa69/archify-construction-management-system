
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle, ArrowUpRight, BarChart3, Download,
  RefreshCw, X,
} from "lucide-react";
import Sidebar from "@/components/dashboard/sidebar";
import Topbar from "@/components/dashboard/topbar";
import { getProjects } from "@/lib/api";
import { clearSession, getAccessToken, getStoredUser } from "@/lib/auth-storage";
import type { User } from "@/types/auth";
import type { Project } from "@/types/project";
import "../dashboard.css";
import "../remaining.css";

type Report = {
  generated_at: string;
  overview: {
    project_id: string;
    project_name: string;
    status: string;
    progress_percentage: number;
    budget: number;
    actual_cost: number;
    remaining_budget: number;
    budget_utilization_percentage: number;
  };
  milestones: {
    total: number;
    not_started: number;
    in_progress: number;
    completed: number;
    on_hold: number;
    overdue: number;
    average_progress_percentage: number;
  };
  workers: {
    total: number;
    active: number;
    inactive: number;
    attendance_records: number;
    present: number;
    absent: number;
    half_day: number;
    leave: number;
    total_work_units: number;
  };
  wages: {
    total_records: number;
    pending: number;
    partially_paid: number;
    paid: number;
    gross_wages: number;
    amount_paid: number;
    outstanding_balance: number;
  };
  materials: {
    total_materials: number;
    available: number;
    low_stock: number;
    out_of_stock: number;
    inventory_value: number;
    material_usage_records: number;
    usage_by_unit: Record<string, number>;
    total_usage_cost: number;
  };
};

const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 2,
  }).format(value);

const number = (value: number) =>
  new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(value);

function errorMessage(value: unknown) {
  return value instanceof Error ? value.message : "Unable to load report.";
}

async function reportRequest(id: string, token: string): Promise<Report> {
  const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");
  if (!base) throw new Error("NEXT_PUBLIC_API_URL is not configured.");
  const response = await fetch(`${base}/reports/projects/${id}/summary`, {
    cache: "no-store",
    headers: { Authorization: `Bearer ${token}` },
  });
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = data && typeof data === "object" && "detail" in data
      ? data.detail : null;
    throw new Error(typeof detail === "string" ? detail : "Unable to load report.");
  }
  return data as Report;
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rm-metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export default function ReportsPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const loadReport = useCallback(async (id: string, token: string) =>
    reportRequest(id, token), []);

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
        const first = data[0]?.id ?? "";
        setProjectId(first);
        if (first) {
          const result = await loadReport(first, token);
          if (active) setReport(result);
        }
      } catch (reason) {
        if (active) setError(errorMessage(reason));
      } finally {
        if (active) setLoading(false);
      }
    }
    void initialize();
    return () => { active = false; };
  }, [router, loadReport]);

  async function changeProject(id: string) {
    setProjectId(id);
    setReport(null);
    setError("");
    const token = getAccessToken();
    if (!id || !token) return;
    setLoading(true);
    try {
      setReport(await loadReport(id, token));
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setLoading(false);
    }
  }

  async function refresh() {
    const token = getAccessToken();
    if (!token || !projectId) return;
    setLoading(true);
    setError("");
    try {
      setReport(await loadReport(projectId, token));
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setLoading(false);
    }
  }

  async function downloadCSV() {
    const token = getAccessToken();
    const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");
    if (!token || !base || !projectId || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(
        `${base}/reports/projects/${projectId}/csv`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      if (!response.ok) {
        const data: unknown = await response.json().catch(() => null);
        const detail = data && typeof data === "object" && "detail" in data
          ? data.detail : null;
        throw new Error(typeof detail === "string" ? detail : "CSV export failed.");
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `archify_project_${projectId}_report.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(url);
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setBusy(false);
    }
  }

  if (!user) return null;

  return (
    <div className="rm-screen">
      <Sidebar role={user.role} />
      <div className="rm-main">
        <Topbar user={user} />
        <main className="rm-content">
          <header className="rm-heading">
            <div>
              <p className="rm-eyebrow">PROJECT INTELLIGENCE / ANALYTICS</p>
              <h1>Reports & analytics.</h1>
              <p>Financial, workforce and construction activity from your project records.</p>
            </div>
            <div className="rm-actions">
              <button type="button" className="rm-button rm-outline"
                disabled={loading || busy || !projectId} onClick={() => void refresh()}>
                <RefreshCw size={16} /> Refresh
              </button>
              <button type="button" className="rm-button rm-primary"
                disabled={loading || busy || !report} onClick={() => void downloadCSV()}>
                <Download size={16} /> {busy ? "Exporting..." : "Export CSV"}
              </button>
            </div>
          </header>

          <section className="rm-panel rm-selector">
            <label htmlFor="rm-report-project">CURRENT PROJECT</label>
            <select id="rm-report-project" value={projectId}
              onChange={(event) => void changeProject(event.target.value)}>
              {projects.length === 0 && <option value="">No projects available</option>}
              {projects.map((project) => (
                <option key={project.id} value={project.id}>{project.name}</option>
              ))}
            </select>
            {report && (
              <Link className="rm-inline-link" href={`/dashboard/projects/${projectId}`}>
                Project details <ArrowUpRight size={15} />
              </Link>
            )}
          </section>

          {error && <div className="rm-alert" role="alert">
            <AlertCircle size={17} /> {error}
            <button type="button" aria-label="Dismiss" onClick={() => setError("")}>
              <X size={16} />
            </button>
          </div>}

          {loading ? <div className="rm-empty rm-panel">Loading project report...</div> :
            !report ? <div className="rm-empty rm-panel">
              {projects.length === 0 ? "No accessible projects found." : "Report unavailable."}
            </div> : (
              <>
                <div className="rm-stats">
                  <article><span>Approved project budget</span>
                    <strong>{money(report.overview.budget)}</strong>
                    <small>Project budget</small></article>
                  <article><span>Actual cost recorded</span>
                    <strong>{money(report.overview.actual_cost)}</strong>
                    <small>{number(report.overview.budget_utilization_percentage)}% budget used</small>
                  </article>
                  <article className="rm-dark">
                    <span>Remaining budget</span>
                    <strong>{money(report.overview.remaining_budget)}</strong>
                    <small>Budget less actual cost</small>
                  </article>
                </div>

                <section className="rm-panel">
                  <div className="rm-section-head">
                    <div><p className="rm-eyebrow">PROJECT OVERVIEW</p>
                      <h2>{report.overview.project_name}</h2></div>
                    <BarChart3 size={22} />
                  </div>
                  <div className="rm-metrics">
                    <Metric label="Project status" value={report.overview.status.replaceAll("_", " ")} />
                    <Metric label="Project progress" value={`${number(report.overview.progress_percentage)}%`} />
                    <Metric label="Budget utilization" value={`${number(report.overview.budget_utilization_percentage)}%`} />
                    <Metric label="Report generated" value={new Date(report.generated_at).toLocaleString("en-IN")} />
                  </div>
                  <div className="rm-progress">
                    <div style={{ width: `${Math.min(100, Math.max(0, report.overview.progress_percentage))}%` }} />
                  </div>
                </section>

                <div className="rm-report-grid">
                  <section className="rm-panel">
                    <div className="rm-section-head"><h2>Milestones</h2></div>
                    <div className="rm-metrics">
                      <Metric label="Total" value={report.milestones.total} />
                      <Metric label="Not started" value={report.milestones.not_started} />
                      <Metric label="In progress" value={report.milestones.in_progress} />
                      <Metric label="Completed" value={report.milestones.completed} />
                      <Metric label="On hold" value={report.milestones.on_hold} />
                      <Metric label="Overdue" value={report.milestones.overdue} />
                      <Metric label="Average milestone progress"
                        value={`${number(report.milestones.average_progress_percentage)}%`} />
                    </div>
                  </section>
                  <section className="rm-panel">
                    <div className="rm-section-head"><h2>Workers & attendance</h2></div>
                    <div className="rm-metrics">
                      <Metric label="Total workers" value={report.workers.total} />
                      <Metric label="Active workers" value={report.workers.active} />
                      <Metric label="Inactive workers" value={report.workers.inactive} />
                      <Metric label="Attendance records" value={report.workers.attendance_records} />
                      <Metric label="Present" value={report.workers.present} />
                      <Metric label="Absent" value={report.workers.absent} />
                      <Metric label="Half-day" value={report.workers.half_day} />
                      <Metric label="Leave" value={report.workers.leave} />
                      <Metric label="Total work units" value={number(report.workers.total_work_units)} />
                    </div>
                  </section>
                  <section className="rm-panel">
                    <div className="rm-section-head"><h2>Wages & payments</h2></div>
                    <div className="rm-metrics">
                      <Metric label="Wage records" value={report.wages.total_records} />
                      <Metric label="Pending" value={report.wages.pending} />
                      <Metric label="Partially paid" value={report.wages.partially_paid} />
                      <Metric label="Paid" value={report.wages.paid} />
                      <Metric label="Gross wages" value={money(report.wages.gross_wages)} />
                      <Metric label="Amount paid" value={money(report.wages.amount_paid)} />
                      <Metric label="Outstanding" value={money(report.wages.outstanding_balance)} />
                    </div>
                  </section>
                  <section className="rm-panel">
                    <div className="rm-section-head"><h2>Materials & inventory</h2></div>
                    <div className="rm-metrics">
                      <Metric label="Materials" value={report.materials.total_materials} />
                      <Metric label="Available" value={report.materials.available} />
                      <Metric label="Low stock" value={report.materials.low_stock} />
                      <Metric label="Out of stock" value={report.materials.out_of_stock} />
                      <Metric label="Inventory value" value={money(report.materials.inventory_value)} />
                      <Metric label="Usage records" value={report.materials.material_usage_records} />
                      <Metric label="Total usage cost" value={money(report.materials.total_usage_cost)} />
                      {Object.entries(report.materials.usage_by_unit).map(([unit, quantity]) =>
                        <Metric key={unit} label={`Used (${unit})`} value={number(quantity)} />)}
                    </div>
                  </section>
                </div>
              </>
            )}
        </main>
      </div>
    </div>
  );
}
