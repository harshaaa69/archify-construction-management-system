"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Banknote,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  Clock3,
  HardHat,
  IndianRupee,
  LoaderCircle,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { getCurrentUser } from "@/lib/api";
import type { User } from "@/types/auth";
import "./worker-dashboard.css";

type WorkerStatus = "active" | "inactive";

type AttendanceStatus =
  | "present"
  | "absent"
  | "half_day"
  | "leave"
  | string;

type WageStatus = "pending" | "partially_paid" | "paid" | string;

interface WorkerRecord {
  id: string;
  project_id: string;
  user_id: string | null;
  full_name: string;
  worker_type: string;
  joining_date: string;
  daily_wage: string;
  status: WorkerStatus;
}

interface ProjectRecord {
  id: string;
  name: string;
  location: string;
  status: string;
  progress_percentage: number;
}

interface AttendanceRecord {
  id: string;
  project_id: string;
  worker_id: string;
  attendance_date: string;
  status: AttendanceStatus;
  work_units: string;
  remarks: string | null;
}

interface WageRecord {
  id: string;
  project_id: string;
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
}

interface WorkerAssignment {
  worker: WorkerRecord;
  project: ProjectRecord;
  attendance: AttendanceRecord[];
  wages: WageRecord[];
}

interface WorkerOverview {
  assignments: WorkerAssignment[];
}

type AttendanceItem = AttendanceRecord & {
  projectName: string;
};

type WageItem = WageRecord & {
  projectName: string;
};

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000"
).replace(/\/$/, "");

const moneyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

function formatMoney(value: number): string {
  return moneyFormatter.format(value);
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "Not available";

  const date = new Date(`${value.slice(0, 10)}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatStatus(value: string): string {
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function numberValue(value: string | number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function findAccessToken(): string | null {
  return (
    window.localStorage.getItem("access_token") ||
    window.localStorage.getItem("archify_access_token") ||
    window.localStorage.getItem("token")
  );
}

async function getWorkerOverview(
  token: string,
): Promise<WorkerOverview> {
  const response = await fetch(`${API_URL}/worker/me/overview`, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    let message = "Unable to load your worker information.";

    try {
      const body = await response.json();

      if (typeof body.detail === "string") {
        message = body.detail;
      }
    } catch {
      // The default message is used if the response is not JSON.
    }

    throw new Error(message);
  }

  return (await response.json()) as WorkerOverview;
}

function getAttendanceClass(status: string): string {
  switch (status) {
    case "present":
      return "worker-status-present";
    case "half_day":
      return "worker-status-half";
    case "absent":
      return "worker-status-absent";
    default:
      return "worker-status-neutral";
  }
}

function getWageClass(status: string): string {
  switch (status) {
    case "paid":
      return "worker-status-present";
    case "partially_paid":
      return "worker-status-half";
    default:
      return "worker-status-neutral";
  }
}

export default function WorkerDashboardPage() {
  const [user, setUser] = useState<User | null>(null);
  const [overview, setOverview] = useState<WorkerOverview | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedProject, setSelectedProject] = useState("all");

  const loadOverview = useCallback(async (accessToken: string) => {
    const data = await getWorkerOverview(accessToken);
    setOverview(data);
  }, []);

  useEffect(() => {
    let active = true;

    async function initialize() {
      const storedToken = findAccessToken();

      if (!storedToken) {
        if (active) {
          setError("Your session was not found. Please sign in again.");
          setLoading(false);
        }
        return;
      }

      try {
        const currentUser = await getCurrentUser(storedToken);

        if (!active) return;

        if (currentUser.role !== "worker") {
          setError("This dashboard is available to worker accounts only.");
          setLoading(false);
          return;
        }

        const data = await getWorkerOverview(storedToken);

        if (!active) return;

        setToken(storedToken);
        setUser(currentUser);
        setOverview(data);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load your dashboard.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void initialize();

    return () => {
      active = false;
    };
  }, []);

  const refresh = async () => {
    if (!token || refreshing) return;

    setRefreshing(true);
    setError(null);

    try {
      await loadOverview(token);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to refresh dashboard.",
      );
    } finally {
      setRefreshing(false);
    }
  };

  const assignments = useMemo(
    () => overview?.assignments ?? [],
    [overview],
  );

  const visibleAssignments = useMemo(() => {
    if (selectedProject === "all") {
      return assignments;
    }

    return assignments.filter(
      (assignment) => assignment.project.id === selectedProject,
    );
  }, [assignments, selectedProject]);

  const attendance = useMemo<AttendanceItem[]>(
    () =>
      visibleAssignments
        .flatMap((assignment) =>
          assignment.attendance.map((record) => ({
            ...record,
            projectName: assignment.project.name,
          })),
        )
        .sort((a, b) =>
          b.attendance_date.localeCompare(a.attendance_date),
        ),
    [visibleAssignments],
  );

  const wages = useMemo<WageItem[]>(
    () =>
      visibleAssignments
        .flatMap((assignment) =>
          assignment.wages.map((record) => ({
            ...record,
            projectName: assignment.project.name,
          })),
        )
        .sort((a, b) => b.period_end.localeCompare(a.period_end)),
    [visibleAssignments],
  );

  const totals = useMemo(() => {
    const workUnits = attendance.reduce(
      (sum, item) => sum + numberValue(item.work_units),
      0,
    );

    const gross = wages.reduce(
      (sum, item) => sum + numberValue(item.gross_wage),
      0,
    );

    const paid = wages.reduce(
      (sum, item) => sum + numberValue(item.amount_paid),
      0,
    );

    const balance = wages.reduce(
      (sum, item) => sum + numberValue(item.balance_amount),
      0,
    );

    const activeProjects = visibleAssignments.filter(
      (assignment) => assignment.worker.status === "active",
    ).length;

    return {
      workUnits,
      gross,
      paid,
      balance,
      activeProjects,
    };
  }, [attendance, wages, visibleAssignments]);

  if (loading) {
    return (
      <div className="worker-loading-screen">
        <div className="worker-loading-mark">
          <HardHat size={28} strokeWidth={1.7} />
        </div>
        <LoaderCircle className="worker-spin" size={24} />
        <p>Preparing your workspace...</p>
      </div>
    );
  }

  if (!user || !overview) {
    return (
      <main className="worker-error-screen">
        <div className="worker-error-card">
          <AlertCircle size={30} />
          <h1>Unable to open your workspace</h1>
          <p>{error || "Please sign in again to continue."}</p>
          <Link href="/dashboard" className="worker-primary-link">
            <ArrowLeft size={16} />
            Back to dashboard
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="worker-dashboard">
      <div className="worker-shell">
        <header className="worker-topbar">
          <div className="worker-brand">
            <div className="worker-brand-icon">
              <HardHat size={21} strokeWidth={1.8} />
            </div>

            <div>
              <strong>ARCHIFY</strong>
              <span>Worker workspace</span>
            </div>
          </div>

          <div className="worker-topbar-actions">
            <button
              type="button"
              className="worker-refresh-button"
              onClick={() => void refresh()}
              disabled={refreshing}
            >
              <RefreshCw
                size={16}
                className={refreshing ? "worker-spin" : ""}
              />
              <span>Refresh</span>
            </button>

            <Link href="/dashboard" className="worker-back-link">
              <ArrowLeft size={16} />
              <span>Main dashboard</span>
            </Link>
          </div>
        </header>

        <section className="worker-hero">
          <div className="worker-hero-content">
            <div className="worker-eyebrow">
              <span className="worker-eyebrow-dot" />
              YOUR WORKSPACE
            </div>

            <h1>
              Welcome back,
              <br />
              <span>{user.full_name.split(" ")[0]}</span>
            </h1>

            <p>
              Stay up to date with your project assignments,
              attendance and wage payments in one place.
            </p>

            <div className="worker-hero-meta">
              <span>
                <ShieldCheck size={16} />
                Personal workspace
              </span>
              <span>
                <BriefcaseBusiness size={16} />
                {assignments.length}{" "}
                {assignments.length === 1
                  ? "project assignment"
                  : "project assignments"}
              </span>
            </div>
          </div>

          <div className="worker-hero-visual" aria-hidden="true">
            <div className="worker-visual-circle worker-circle-one" />
            <div className="worker-visual-circle worker-circle-two" />
            <div className="worker-visual-card">
              <div className="worker-visual-card-top">
                <span>WORK OVERVIEW</span>
                <CheckCircle2 size={20} />
              </div>
              <div className="worker-visual-figure">
                {totals.workUnits.toLocaleString("en-IN", {
                  maximumFractionDigits: 2,
                })}
              </div>
              <div className="worker-visual-label">
                Total recorded work units
              </div>
              <div className="worker-visual-bars">
                <span />
                <span />
                <span />
                <span />
                <span />
                <span />
                <span />
              </div>
            </div>
          </div>
        </section>

        {error && (
          <div className="worker-inline-error" role="alert">
            <AlertCircle size={18} />
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError(null)}
              aria-label="Dismiss message"
            >
              ×
            </button>
          </div>
        )}

        {assignments.length > 1 && (
          <div className="worker-filter-row">
            <div>
              <span className="worker-filter-eyebrow">VIEWING</span>
              <strong>Workspace overview</strong>
            </div>

            <select
              aria-label="Filter by project"
              value={selectedProject}
              onChange={(event) =>
                setSelectedProject(event.target.value)
              }
            >
              <option value="all">All projects</option>
              {assignments.map((assignment) => (
                <option
                  key={assignment.worker.id}
                  value={assignment.project.id}
                >
                  {assignment.project.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <section
          className="worker-stats"
          aria-label="Worker statistics"
        >
          <article className="worker-stat-card">
            <div className="worker-stat-header">
              <span>Active assignments</span>
              <div className="worker-stat-icon">
                <BriefcaseBusiness size={19} />
              </div>
            </div>
            <strong>{totals.activeProjects}</strong>
            <p>Currently assigned projects</p>
          </article>

          <article className="worker-stat-card">
            <div className="worker-stat-header">
              <span>Work units</span>
              <div className="worker-stat-icon">
                <CalendarDays size={19} />
              </div>
            </div>
            <strong>
              {totals.workUnits.toLocaleString("en-IN", {
                maximumFractionDigits: 2,
              })}
            </strong>
            <p>Recorded from attendance</p>
          </article>

          <article className="worker-stat-card">
            <div className="worker-stat-header">
              <span>Amount received</span>
              <div className="worker-stat-icon">
                <Wallet size={19} />
              </div>
            </div>
            <strong>{formatMoney(totals.paid)}</strong>
            <p>Total recorded wage payments</p>
          </article>

          <article className="worker-stat-card worker-stat-highlight">
            <div className="worker-stat-header">
              <span>Pending balance</span>
              <div className="worker-stat-icon">
                <IndianRupee size={19} />
              </div>
            </div>
            <strong>{formatMoney(totals.balance)}</strong>
            <p>Unpaid balance in wage records</p>
          </article>
        </section>

        <div className="worker-main-grid">
          <section className="worker-panel worker-projects-panel">
            <div className="worker-panel-heading">
              <div>
                <span className="worker-section-eyebrow">
                  WORK ALLOCATION
                </span>
                <h2>My projects</h2>
              </div>
              <span className="worker-count">
                {visibleAssignments.length}
              </span>
            </div>

            {visibleAssignments.length === 0 ? (
              <div className="worker-empty-state">
                <BriefcaseBusiness size={28} />
                <h3>No project assignments yet</h3>
                <p>
                  Your assigned construction projects will appear
                  here once your account is linked.
                </p>
              </div>
            ) : (
              <div className="worker-project-list">
                {visibleAssignments.map((assignment) => (
                  <article
                    key={assignment.worker.id}
                    className="worker-project-card"
                  >
                    <div className="worker-project-top">
                      <div className="worker-project-logo">
                        <HardHat size={20} />
                      </div>
                      <span
                        className={`worker-pill ${
                          assignment.worker.status === "active"
                            ? "worker-status-present"
                            : "worker-status-neutral"
                        }`}
                      >
                        {formatStatus(assignment.worker.status)}
                      </span>
                    </div>

                    <h3>{assignment.project.name}</h3>

                    <p className="worker-project-location">
                      <MapPin size={15} />
                      {assignment.project.location}
                    </p>

                    <div className="worker-project-details">
                      <div>
                        <span>Assigned role</span>
                        <strong>
                          {assignment.worker.worker_type}
                        </strong>
                      </div>
                      <div>
                        <span>Joined</span>
                        <strong>
                          {formatDate(
                            assignment.worker.joining_date,
                          )}
                        </strong>
                      </div>
                      <div>
                        <span>Daily wage</span>
                        <strong>
                          {formatMoney(
                            numberValue(
                              assignment.worker.daily_wage,
                            ),
                          )}
                        </strong>
                      </div>
                    </div>

                    <div className="worker-progress">
                      <div className="worker-progress-heading">
                        <span>Project progress</span>
                        <strong>
                          {assignment.project.progress_percentage}%
                        </strong>
                      </div>

                      <div className="worker-progress-track">
                        <div
                          className="worker-progress-fill"
                          style={{
                            width: `${Math.max(
                              0,
                              Math.min(
                                100,
                                assignment.project
                                  .progress_percentage,
                              ),
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="worker-panel worker-attendance-panel">
            <div className="worker-panel-heading">
              <div>
                <span className="worker-section-eyebrow">
                  WORK HISTORY
                </span>
                <h2>Recent attendance</h2>
              </div>
              <div className="worker-heading-icon">
                <Clock3 size={19} />
              </div>
            </div>

            {attendance.length === 0 ? (
              <div className="worker-empty-state">
                <CalendarDays size={28} />
                <h3>No attendance recorded</h3>
                <p>
                  Your attendance history will appear after
                  your supervisor records it.
                </p>
              </div>
            ) : (
              <div className="worker-attendance-list">
                {attendance.slice(0, 7).map((record) => (
                  <div
                    className="worker-attendance-item"
                    key={record.id}
                  >
                    <div className="worker-date-icon">
                      <CalendarDays size={18} />
                    </div>

                    <div className="worker-attendance-info">
                      <strong>
                        {formatDate(record.attendance_date)}
                      </strong>
                      <span>{record.projectName}</span>
                    </div>

                    <div className="worker-attendance-result">
                      <span
                        className={`worker-pill ${getAttendanceClass(
                          record.status,
                        )}`}
                      >
                        {formatStatus(record.status)}
                      </span>
                      <small>
                        {numberValue(record.work_units)} units
                      </small>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <section className="worker-panel worker-wages-panel">
          <div className="worker-panel-heading">
            <div>
              <span className="worker-section-eyebrow">
                PAYMENT RECORDS
              </span>
              <h2>Wages & payments</h2>
              <p>
                Your earnings and payment history across
                assigned projects.
              </p>
            </div>
            <div className="worker-heading-icon">
              <Banknote size={20} />
            </div>
          </div>

          {wages.length === 0 ? (
            <div className="worker-empty-state">
              <Wallet size={28} />
              <h3>No wage records available</h3>
              <p>
                Wage details will appear after they are
                generated by your project supervisor.
              </p>
            </div>
          ) : (
            <>
              <div className="worker-wage-summary">
                <div>
                  <span>Total gross wages</span>
                  <strong>{formatMoney(totals.gross)}</strong>
                </div>
                <div>
                  <span>Total paid</span>
                  <strong>{formatMoney(totals.paid)}</strong>
                </div>
                <div>
                  <span>Remaining balance</span>
                  <strong>{formatMoney(totals.balance)}</strong>
                </div>
              </div>

              <div className="worker-table-scroll">
                <table className="worker-wage-table">
                  <thead>
                    <tr>
                      <th>Project / Period</th>
                      <th>Work units</th>
                      <th>Gross wage</th>
                      <th>Paid</th>
                      <th>Balance</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {wages.map((wage) => (
                      <tr key={wage.id}>
                        <td>
                          <strong>{wage.projectName}</strong>
                          <span>
                            {formatDate(wage.period_start)} –{" "}
                            {formatDate(wage.period_end)}
                          </span>
                        </td>
                        <td>
                          {numberValue(wage.total_work_units)}
                        </td>
                        <td>
                          {formatMoney(
                            numberValue(wage.gross_wage),
                          )}
                        </td>
                        <td>
                          {formatMoney(
                            numberValue(wage.amount_paid),
                          )}
                        </td>
                        <td>
                          {formatMoney(
                            numberValue(wage.balance_amount),
                          )}
                        </td>
                        <td>
                          <span
                            className={`worker-pill ${getWageClass(
                              wage.status,
                            )}`}
                          >
                            {formatStatus(wage.status)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>

        <footer className="worker-footer">
          <div>
            <HardHat size={17} />
            <span>ARCHIFY Worker Workspace</span>
          </div>
          <span>
            Your work records, securely connected to your account.
          </span>
        </footer>
      </div>
    </main>
  );
}