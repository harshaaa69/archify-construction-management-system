
"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpRight,
  CalendarDays,
  Check,
  ClipboardCheck,
  IndianRupee,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Users,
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
import "./workers.css";

type WorkerStatus = "active" | "inactive";
type AttendanceStatus = "present" | "absent" | "half_day" | "leave";
type WageStatus = "pending" | "partially_paid" | "paid";
type Section = "workers" | "attendance" | "wages";

type Worker = {
  id: string;
  project_id: string;
  user_id: string | null;
  full_name: string;
  phone_number: string;
  worker_type: string;
  address: string | null;
  daily_wage: string;
  joining_date: string;
  status: WorkerStatus;
};

type Attendance = {
  id: string;
  project_id: string;
  worker_id: string;
  attendance_date: string;
  status: AttendanceStatus;
  work_units: string;
  remarks: string | null;
};

type Wage = {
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
  remarks: string | null;
};

type WorkerForm = {
  full_name: string;
  phone_number: string;
  worker_type: string;
  address: string;
  daily_wage: string;
  joining_date: string;
};

type AttendanceForm = {
  worker_id: string;
  attendance_date: string;
  status: AttendanceStatus;
  remarks: string;
};

type WageForm = {
  worker_id: string;
  period_start: string;
  period_end: string;
  amount_paid: string;
  payment_date: string;
  remarks: string;
};

function localDate() {
  const current = new Date();
  const local = new Date(
    current.getTime() - current.getTimezoneOffset() * 60000,
  );
  return local.toISOString().slice(0, 10);
}

const money = (value: string | number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value));

function readable(value: string) {
  return value
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function getApiError(data: unknown, fallback: string) {
  if (!data || typeof data !== "object" || !("detail" in data)) {
    return fallback;
  }

  const detail = data.detail;

  if (typeof detail === "string") return detail;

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

        return "Invalid request";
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
    throw new Error("NEXT_PUBLIC_API_URL is not configured.");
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
    throw new Error("Cannot reach FastAPI. Check the backend server.");
  }

  if (response.status === 204) return undefined as T;

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      getApiError(data, `Request failed (${response.status})`),
    );
  }

  return data as T;
}

function blankWorker(): WorkerForm {
  return {
    full_name: "",
    phone_number: "",
    worker_type: "",
    address: "",
    daily_wage: "0",
    joining_date: localDate(),
  };
}

export default function WorkersPage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState("");
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [wages, setWages] = useState<Wage[]>([]);

  const [section, setSection] = useState<Section>("workers");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState(localDate());

  const [workerDialog, setWorkerDialog] = useState(false);
  const [editingWorker, setEditingWorker] = useState<string | null>(null);
  const [workerForm, setWorkerForm] = useState<WorkerForm>(blankWorker);

  const [attendanceDialog, setAttendanceDialog] = useState(false);
  const [editingAttendance, setEditingAttendance] = useState<string | null>(null);
  const [attendanceForm, setAttendanceForm] = useState<AttendanceForm>({
    worker_id: "",
    attendance_date: localDate(),
    status: "present",
    remarks: "",
  });

  const [wageDialog, setWageDialog] = useState(false);
  const [editingWage, setEditingWage] = useState<string | null>(null);
  const [wageForm, setWageForm] = useState<WageForm>({
    worker_id: "",
    period_start: localDate(),
    period_end: localDate(),
    amount_paid: "0",
    payment_date: "",
    remarks: "",
  });

  const canManage =
    user?.role === "admin" ||
    user?.role === "civil_engineer" ||
    user?.role === "contractor";

  const canChangeStatus =
    user?.role === "admin" || user?.role === "civil_engineer";

  const loadRecords = useCallback(async (id: string, token: string) => {
    const [workerData, attendanceData, wageData] = await Promise.all([
      api<Worker[]>(`/projects/${id}/workers`, token),
      api<Attendance[]>(`/projects/${id}/attendance`, token),
      api<Wage[]>(`/projects/${id}/wages`, token),
    ]);

    return { workerData, attendanceData, wageData };
  }, []);

  useEffect(() => {
    let active = true;

    async function initialize() {
      const token = getAccessToken();
      const storedUser = getStoredUser();

      if (!token || !storedUser) {
        clearSession();
        router.replace("/login");
        return;
      }

      if (storedUser.role === "worker") {
        router.replace("/worker");
        return;
      }

      if (
        storedUser.role !== "client" &&
        storedUser.role !== "contractor" &&
        storedUser.role !== "civil_engineer" &&
        storedUser.role !== "admin"
      ) {
        router.replace("/dashboard");
        return;
      }

      setUser(storedUser);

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
          setLoading(false);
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
    if (!projectId) return;

    let active = true;
    const token = getAccessToken();

    if (!token) return;

    async function load() {
      setLoading(true);
      setError("");
      setSuccess("");

      try {
        const data = await loadRecords(projectId, token!);

        if (!active) return;

        setWorkers(data.workerData);
        setAttendance(data.attendanceData);
        setWages(data.wageData);
      } catch (reason) {
        if (active) {
          setError(
            reason instanceof Error
              ? reason.message
              : "Unable to load worker records",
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
  }, [projectId, loadRecords]);

  async function refresh() {
    const token = getAccessToken();

    if (!token || !projectId) return;

    const data = await loadRecords(projectId, token);

    setWorkers(data.workerData);
    setAttendance(data.attendanceData);
    setWages(data.wageData);
  }

  function getWorkerName(id: string) {
    return workers.find((item) => item.id === id)?.full_name ?? "Worker";
  }

  const filteredWorkers = useMemo(() => {
    const query = search.toLowerCase().trim();

    return workers.filter((worker) =>
      [worker.full_name, worker.worker_type, worker.phone_number]
        .some((value) => value.toLowerCase().includes(query)),
    );
  }, [workers, search]);

  const dailyRecords = attendance.filter(
    (record) => record.attendance_date === dateFilter,
  );

  const attendanceByWorker = new Map(
    dailyRecords.map((record) => [record.worker_id, record]),
  );

  const activeWorkers = workers.filter((worker) => worker.status === "active");

  const presentWorkers = dailyRecords.filter(
    (record) => record.status === "present" || record.status === "half_day",
  ).length;

  const outstandingWages = wages.reduce(
    (total, wage) => total + Number(wage.balance_amount),
    0,
  );

  function openWorker(worker?: Worker) {
    setEditingWorker(worker?.id ?? null);
    setWorkerForm(
      worker
        ? {
            full_name: worker.full_name,
            phone_number: worker.phone_number,
            worker_type: worker.worker_type,
            address: worker.address ?? "",
            daily_wage: worker.daily_wage,
            joining_date: worker.joining_date,
          }
        : blankWorker(),
    );
    setError("");
    setWorkerDialog(true);
  }

  async function saveWorker(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const token = getAccessToken();
    if (!token || !projectId || !canManage) return;

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      const payload = {
        ...workerForm,
        full_name: workerForm.full_name.trim(),
        phone_number: workerForm.phone_number.trim(),
        worker_type: workerForm.worker_type.trim(),
        address: workerForm.address.trim() || null,
        daily_wage: Number(workerForm.daily_wage),
      };

      await api(
        editingWorker
          ? `/projects/${projectId}/workers/${editingWorker}`
          : `/projects/${projectId}/workers`,
        token,
        {
          method: editingWorker ? "PATCH" : "POST",
          body: JSON.stringify(payload),
        },
      );

      await refresh();

      setWorkerDialog(false);
      setSuccess(editingWorker ? "Worker updated." : "Worker registered.");
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Unable to save worker",
      );
    } finally {
      setBusy(false);
    }
  }

  async function changeWorkerStatus(worker: Worker) {
    if (!canChangeStatus) return;

    const action = worker.status === "active" ? "deactivate" : "activate";

    if (!window.confirm(`${readable(action)} ${worker.full_name}?`)) return;

    const token = getAccessToken();
    if (!token) return;

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      await api(
        `/projects/${projectId}/workers/${worker.id}/${action}`,
        token,
        { method: "PATCH" },
      );

      await refresh();
      setSuccess(`Worker ${action === "activate" ? "activated" : "deactivated"}.`);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Unable to update status",
      );
    } finally {
      setBusy(false);
    }
  }

  function openAttendance(worker?: Worker, record?: Attendance) {
    setEditingAttendance(record?.id ?? null);
    setAttendanceForm({
      worker_id: record?.worker_id ?? worker?.id ?? activeWorkers[0]?.id ?? "",
      attendance_date: record?.attendance_date ?? dateFilter,
      status: record?.status ?? "present",
      remarks: record?.remarks ?? "",
    });
    setError("");
    setAttendanceDialog(true);
  }

  async function saveAttendance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const token = getAccessToken();
    if (!token || !projectId || !canManage) return;

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      await api(
        editingAttendance
          ? `/projects/${projectId}/attendance/${editingAttendance}`
          : `/projects/${projectId}/attendance`,
        token,
        {
          method: editingAttendance ? "PATCH" : "POST",
          body: JSON.stringify(
            editingAttendance
              ? {
                  status: attendanceForm.status,
                  remarks: attendanceForm.remarks.trim() || null,
                }
              : {
                  worker_id: attendanceForm.worker_id,
                  attendance_date: attendanceForm.attendance_date,
                  status: attendanceForm.status,
                  remarks: attendanceForm.remarks.trim() || null,
                },
          ),
        },
      );

      await refresh();
      setAttendanceDialog(false);
      setSuccess(
        editingAttendance ? "Attendance corrected." : "Attendance recorded.",
      );
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to save attendance",
      );
    } finally {
      setBusy(false);
    }
  }

  function openWage(wage?: Wage) {
    setEditingWage(wage?.id ?? null);
    setWageForm({
      worker_id: wage?.worker_id ?? activeWorkers[0]?.id ?? "",
      period_start: wage?.period_start ?? localDate().slice(0, 8) + "01",
      period_end: wage?.period_end ?? localDate(),
      amount_paid: wage?.amount_paid ?? "0",
      payment_date: wage?.payment_date ?? "",
      remarks: wage?.remarks ?? "",
    });
    setError("");
    setWageDialog(true);
  }

  async function saveWage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const token = getAccessToken();
    if (!token || !projectId || !canManage) return;

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      await api(
        editingWage
          ? `/projects/${projectId}/wages/${editingWage}`
          : `/projects/${projectId}/wages`,
        token,
        {
          method: editingWage ? "PATCH" : "POST",
          body: JSON.stringify(
            editingWage
              ? {
                  amount_paid: Number(wageForm.amount_paid),
                  payment_date: wageForm.payment_date || null,
                  remarks: wageForm.remarks.trim() || null,
                }
              : {
                  worker_id: wageForm.worker_id,
                  period_start: wageForm.period_start,
                  period_end: wageForm.period_end,
                  amount_paid: Number(wageForm.amount_paid),
                  payment_date: wageForm.payment_date || null,
                  remarks: wageForm.remarks.trim() || null,
                },
          ),
        },
      );

      await refresh();
      setWageDialog(false);
      setSuccess(
        editingWage ? "Wage payment updated." : "Wage record generated.",
      );
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Unable to save wages",
      );
    } finally {
      setBusy(false);
    }
  }

  if (!user) return null;

  return (
    <div className="wk-screen">
      <Sidebar role={user.role} />

      <div className="wk-main">
        <Topbar user={user} />

        <main className="wk-content">
          <header className="wk-heading">
            <div>
              <p className="wk-eyebrow">SITE OPERATIONS / WORKFORCE</p>
              <h1>Workforce management.</h1>
              <p>Manage site workers, attendance and wage payments.</p>
            </div>

            <button
              className="wk-btn wk-btn-outline"
              disabled={!projectId || busy}
              onClick={() =>
                void refresh().catch((reason) =>
                  setError(
                    reason instanceof Error ? reason.message : "Refresh failed",
                  ),
                )
              }
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </header>

          <section className="wk-project">
            <div>
              <label htmlFor="wk-project">CURRENT PROJECT</label>
              <select
                id="wk-project"
                value={projectId}
                onChange={(event) => {
                  setProjectId(event.target.value);
                  setWorkers([]);
                  setAttendance([]);
                  setWages([]);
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

            {projectId && (
              <Link href={`/dashboard/projects/${projectId}`}>
                Project details <ArrowUpRight size={15} />
              </Link>
            )}
          </section>

          {error && (
            <div className="wk-alert wk-error" role="alert">
              <AlertCircle size={17} />
              <span>{error}</span>
              <button onClick={() => setError("")} aria-label="Dismiss error">
                <X size={17} />
              </button>
            </div>
          )}

          {success && (
            <div className="wk-alert wk-success" role="status">
              <Check size={17} />
              <span>{success}</span>
              <button onClick={() => setSuccess("")} aria-label="Dismiss">
                <X size={17} />
              </button>
            </div>
          )}

          {loading ? (
            <div className="wk-empty">Loading workforce records...</div>
          ) : !projectId ? (
            <div className="wk-empty">No accessible projects found.</div>
          ) : (
            <>
              <div className="wk-stats">
                <div className="wk-stat">
                  <span>Registered workers</span>
                  <strong>{workers.length}</strong>
                  <small><Users size={14} /> Total project workforce</small>
                </div>
                <div className="wk-stat">
                  <span>Active workers</span>
                  <strong>{activeWorkers.length}</strong>
                  <small>Currently assigned to site</small>
                </div>
                <div className="wk-stat">
                  <span>Present on selected date</span>
                  <strong>{presentWorkers}</strong>
                  <small><ClipboardCheck size={14} /> Includes half days</small>
                </div>
                <div className="wk-stat">
                  <span>Outstanding wages</span>
                  <strong>{money(outstandingWages)}</strong>
                  <small><IndianRupee size={14} /> Recorded unpaid balance</small>
                </div>
              </div>

              <section className="wk-panel">
                <div className="wk-tabs">
                  <button
                    className={section === "workers" ? "active" : ""}
                    onClick={() => setSection("workers")}
                  >
                    <Users size={17} /> Workers
                  </button>
                  <button
                    className={section === "attendance" ? "active" : ""}
                    onClick={() => setSection("attendance")}
                  >
                    <CalendarDays size={17} /> Attendance
                  </button>
                  <button
                    className={section === "wages" ? "active" : ""}
                    onClick={() => setSection("wages")}
                  >
                    <IndianRupee size={17} /> Wages
                  </button>
                </div>

                {section === "workers" && (
                  <>
                    <div className="wk-toolbar">
                      <div className="wk-search">
                        <Search size={17} />
                        <input
                          aria-label="Search workers"
                          placeholder="Search by name, trade or phone"
                          value={search}
                          onChange={(event) => setSearch(event.target.value)}
                        />
                      </div>
                      {canManage && (
                        <button
                          className="wk-btn wk-btn-primary"
                          onClick={() => openWorker()}
                        >
                          <Plus size={17} /> Add worker
                        </button>
                      )}
                    </div>

                    {filteredWorkers.length === 0 ? (
                      <div className="wk-empty">
                        {workers.length
                          ? "No workers match your search."
                          : "No workers registered yet."}
                      </div>
                    ) : (
                      <div className="wk-table-wrap">
                        <table className="wk-table">
                          <thead>
                            <tr>
                              <th>Worker</th>
                              <th>Trade</th>
                              <th>Daily wage</th>
                              <th>Joined</th>
                              <th>Status</th>
                              <th>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredWorkers.map((worker) => (
                              <tr key={worker.id}>
                                <td>
                                  <strong>{worker.full_name}</strong>
                                  <small>{worker.phone_number}</small>
                                </td>
                                <td>{worker.worker_type}</td>
                                <td>{money(worker.daily_wage)}</td>
                                <td>{worker.joining_date}</td>
                                <td>
                                  <span className={`wk-status ${worker.status}`}>
                                    {readable(worker.status)}
                                  </span>
                                </td>
                                <td>
                                  <div className="wk-actions">
                                    {canManage && (
                                      <button
                                        title="Edit worker"
                                        disabled={busy}
                                        onClick={() => openWorker(worker)}
                                      >
                                        <Pencil size={15} />
                                      </button>
                                    )}
                                    {canChangeStatus && (
                                      <button
                                        className="wk-text-action"
                                        disabled={busy}
                                        onClick={() =>
                                          void changeWorkerStatus(worker)
                                        }
                                      >
                                        {worker.status === "active"
                                          ? "Deactivate"
                                          : "Activate"}
                                      </button>
                                    )}
                                    {canManage && worker.status === "active" && (
                                      <button
                                        className="wk-text-action"
                                        disabled={busy}
                                        onClick={() => {
                                          openAttendance(worker);
                                          setSection("attendance");
                                        }}
                                      >
                                        Attendance
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </>
                )}

                {section === "attendance" && (
                  <>
                    <div className="wk-toolbar">
                      <div className="wk-date-control">
                        <label htmlFor="wk-date">Attendance date</label>
                        <input
                          id="wk-date"
                          type="date"
                          max={localDate()}
                          value={dateFilter}
                          onChange={(event) => setDateFilter(event.target.value)}
                        />
                      </div>
                      {canManage && activeWorkers.length > 0 && (
                        <button
                          className="wk-btn wk-btn-primary"
                          onClick={() => openAttendance()}
                        >
                          <Plus size={17} /> Mark attendance
                        </button>
                      )}
                    </div>

                    {workers.length === 0 ? (
                      <div className="wk-empty">
                        Register workers before marking attendance.
                      </div>
                    ) : (
                      <div className="wk-table-wrap">
                        <table className="wk-table">
                          <thead>
                            <tr>
                              <th>Worker</th>
                              <th>Trade</th>
                              <th>Attendance</th>
                              <th>Work units</th>
                              <th>Remarks</th>
                              <th>Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {workers.map((worker) => {
                              const record = attendanceByWorker.get(worker.id);

                              return (
                                <tr key={worker.id}>
                                  <td><strong>{worker.full_name}</strong></td>
                                  <td>{worker.worker_type}</td>
                                  <td>
                                    {record ? (
                                      <span className={`wk-status ${record.status}`}>
                                        {readable(record.status)}
                                      </span>
                                    ) : (
                                      <span className="wk-status unmarked">
                                        Not marked
                                      </span>
                                    )}
                                  </td>
                                  <td>{record?.work_units ?? "—"}</td>
                                  <td>{record?.remarks || "—"}</td>
                                  <td>
                                    {canManage &&
                                      (record ? (
                                        <button
                                          className="wk-text-action"
                                          onClick={() =>
                                            openAttendance(worker, record)
                                          }
                                        >
                                          Edit
                                        </button>
                                      ) : worker.status === "active" &&
                                        dateFilter >= worker.joining_date &&
                                        dateFilter <= localDate() ? (
                                        <button
                                          className="wk-text-action"
                                          onClick={() =>
                                            openAttendance(worker)
                                          }
                                        >
                                          Mark
                                        </button>
                                      ) : (
                                        "—"
                                      ))}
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

                {section === "wages" && (
                  <>
                    <div className="wk-toolbar">
                      <div>
                        <h2>Wage records</h2>
                        <p>Payments are calculated from recorded work units.</p>
                      </div>
                      {canManage && workers.length > 0 && (
                        <button
                          className="wk-btn wk-btn-primary"
                          onClick={() => openWage()}
                        >
                          <Plus size={17} /> Generate wages
                        </button>
                      )}
                    </div>

                    {wages.length === 0 ? (
                      <div className="wk-empty">
                        No wage records generated for this project.
                      </div>
                    ) : (
                      <div className="wk-table-wrap">
                        <table className="wk-table">
                          <thead>
                            <tr>
                              <th>Worker</th>
                              <th>Period</th>
                              <th>Work units</th>
                              <th>Gross</th>
                              <th>Paid</th>
                              <th>Balance</th>
                              <th>Status</th>
                              <th>Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {[...wages]
                              .sort((a, b) =>
                                b.period_end.localeCompare(a.period_end),
                              )
                              .map((wage) => (
                                <tr key={wage.id}>
                                  <td>
                                    <strong>{getWorkerName(wage.worker_id)}</strong>
                                  </td>
                                  <td>
                                    {wage.period_start}
                                    <small>to {wage.period_end}</small>
                                  </td>
                                  <td>{wage.total_work_units}</td>
                                  <td>{money(wage.gross_wage)}</td>
                                  <td>{money(wage.amount_paid)}</td>
                                  <td>{money(wage.balance_amount)}</td>
                                  <td>
                                    <span className={`wk-status ${wage.status}`}>
                                      {readable(wage.status)}
                                    </span>
                                  </td>
                                  <td>
                                    {canManage && (
                                      <button
                                        className="wk-text-action"
                                        onClick={() => openWage(wage)}
                                      >
                                        Update payment
                                      </button>
                                    )}
                                  </td>
                                </tr>
                              ))}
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

      {workerDialog && (
        <div className="wk-overlay">
          <section className="wk-modal" role="dialog" aria-modal="true">
            <div className="wk-modal-header">
              <div>
                <p className="wk-eyebrow">WORKFORCE REGISTRATION</p>
                <h2>{editingWorker ? "Edit worker" : "Register worker"}</h2>
              </div>
              <button
                aria-label="Close"
                disabled={busy}
                onClick={() => setWorkerDialog(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form className="wk-form" onSubmit={saveWorker}>
              <label>
                Full name *
                <input
                  required
                  minLength={2}
                  maxLength={150}
                  value={workerForm.full_name}
                  onChange={(event) =>
                    setWorkerForm({
                      ...workerForm,
                      full_name: event.target.value,
                    })
                  }
                />
              </label>

              <div className="wk-form-grid">
                <label>
                  Phone number *
                  <input
                    required
                    minLength={7}
                    maxLength={20}
                    value={workerForm.phone_number}
                    onChange={(event) =>
                      setWorkerForm({
                        ...workerForm,
                        phone_number: event.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  Worker type *
                  <input
                    required
                    minLength={2}
                    maxLength={100}
                    placeholder="Mason, electrician, helper"
                    value={workerForm.worker_type}
                    onChange={(event) =>
                      setWorkerForm({
                        ...workerForm,
                        worker_type: event.target.value,
                      })
                    }
                  />
                </label>
              </div>

              <div className="wk-form-grid">
                <label>
                  Daily wage (₹)
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={workerForm.daily_wage}
                    onChange={(event) =>
                      setWorkerForm({
                        ...workerForm,
                        daily_wage: event.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  Joining date
                  <input
                    type="date"
                    required
                    value={workerForm.joining_date}
                    onChange={(event) =>
                      setWorkerForm({
                        ...workerForm,
                        joining_date: event.target.value,
                      })
                    }
                  />
                </label>
              </div>

              <label>
                Address
                <textarea
                  rows={2}
                  value={workerForm.address}
                  onChange={(event) =>
                    setWorkerForm({
                      ...workerForm,
                      address: event.target.value,
                    })
                  }
                />
              </label>

              {error && <p className="wk-form-error">{error}</p>}

              <div className="wk-form-actions">
                <button
                  type="button"
                  className="wk-btn wk-btn-outline"
                  disabled={busy}
                  onClick={() => setWorkerDialog(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="wk-btn wk-btn-primary"
                  disabled={busy}
                >
                  {busy ? "Saving..." : "Save worker"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {attendanceDialog && (
        <div className="wk-overlay">
          <section className="wk-modal" role="dialog" aria-modal="true">
            <div className="wk-modal-header">
              <div>
                <p className="wk-eyebrow">DAILY ATTENDANCE</p>
                <h2>
                  {editingAttendance
                    ? "Correct attendance"
                    : "Mark attendance"}
                </h2>
              </div>
              <button
                aria-label="Close"
                disabled={busy}
                onClick={() => setAttendanceDialog(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form className="wk-form" onSubmit={saveAttendance}>
              <label>
                Worker
                <select
                  disabled={Boolean(editingAttendance)}
                  required
                  value={attendanceForm.worker_id}
                  onChange={(event) =>
                    setAttendanceForm({
                      ...attendanceForm,
                      worker_id: event.target.value,
                    })
                  }
                >
                  <option value="">Select worker</option>
                  {workers
                    .filter(
                      (worker) =>
                        worker.status === "active" ||
                        worker.id === attendanceForm.worker_id,
                    )
                    .map((worker) => (
                      <option key={worker.id} value={worker.id}>
                        {worker.full_name}
                      </option>
                    ))}
                </select>
              </label>

              <div className="wk-form-grid">
                <label>
                  Date
                  <input
                    required
                    type="date"
                    disabled={Boolean(editingAttendance)}
                    max={localDate()}
                    value={attendanceForm.attendance_date}
                    onChange={(event) =>
                      setAttendanceForm({
                        ...attendanceForm,
                        attendance_date: event.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  Status
                  <select
                    value={attendanceForm.status}
                    onChange={(event) =>
                      setAttendanceForm({
                        ...attendanceForm,
                        status: event.target.value as AttendanceStatus,
                      })
                    }
                  >
                    <option value="present">Present</option>
                    <option value="half_day">Half day</option>
                    <option value="absent">Absent</option>
                    <option value="leave">Leave</option>
                  </select>
                </label>
              </div>

              <label>
                Remarks
                <textarea
                  rows={2}
                  value={attendanceForm.remarks}
                  onChange={(event) =>
                    setAttendanceForm({
                      ...attendanceForm,
                      remarks: event.target.value,
                    })
                  }
                />
              </label>

              <p className="wk-hint">
                Present = 1 work unit, Half day = 0.5,
                Absent/Leave = 0. The backend calculates work units.
              </p>

              {error && <p className="wk-form-error">{error}</p>}

              <div className="wk-form-actions">
                <button
                  type="button"
                  className="wk-btn wk-btn-outline"
                  disabled={busy}
                  onClick={() => setAttendanceDialog(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="wk-btn wk-btn-primary"
                  disabled={busy}
                >
                  {busy ? "Saving..." : "Save attendance"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {wageDialog && (
        <div className="wk-overlay">
          <section className="wk-modal" role="dialog" aria-modal="true">
            <div className="wk-modal-header">
              <div>
                <p className="wk-eyebrow">WAGE & PAYMENT RECORD</p>
                <h2>
                  {editingWage ? "Update payment" : "Generate wages"}
                </h2>
              </div>
              <button
                aria-label="Close"
                disabled={busy}
                onClick={() => setWageDialog(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form className="wk-form" onSubmit={saveWage}>
              {!editingWage && (
                <>
                  <label>
                    Worker
                    <select
                      required
                      value={wageForm.worker_id}
                      onChange={(event) =>
                        setWageForm({
                          ...wageForm,
                          worker_id: event.target.value,
                        })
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

                  <div className="wk-form-grid">
                    <label>
                      Period start
                      <input
                        required
                        type="date"
                        value={wageForm.period_start}
                        onChange={(event) =>
                          setWageForm({
                            ...wageForm,
                            period_start: event.target.value,
                          })
                        }
                      />
                    </label>
                    <label>
                      Period end
                      <input
                        required
                        type="date"
                        min={wageForm.period_start}
                        value={wageForm.period_end}
                        onChange={(event) =>
                          setWageForm({
                            ...wageForm,
                            period_end: event.target.value,
                          })
                        }
                      />
                    </label>
                  </div>
                </>
              )}

              {editingWage && (
                <p className="wk-hint">
                  Worker: {getWorkerName(wageForm.worker_id)}
                  <br />
                  Wage period: {wageForm.period_start} to {wageForm.period_end}
                  <br />
                  Gross wage:{" "}
                  {money(
                    wages.find((item) => item.id === editingWage)
                      ?.gross_wage ?? 0,
                  )}
                  <br />
                  Enter the cumulative amount paid, not just
                  the latest instalment.
                </p>
              )}

              <div className="wk-form-grid">
                <label>
                  Total amount paid (₹)
                  <input
                    type="number"
                    min="0"
                    max={
                      editingWage
                        ? wages.find((item) => item.id === editingWage)
                            ?.gross_wage
                        : undefined
                    }
                    step="0.01"
                    required
                    value={wageForm.amount_paid}
                    onChange={(event) =>
                      setWageForm({
                        ...wageForm,
                        amount_paid: event.target.value,
                      })
                    }
                  />
                </label>
                <label>
                  Payment date
                  <input
                    type="date"
                    value={wageForm.payment_date}
                    onChange={(event) =>
                      setWageForm({
                        ...wageForm,
                        payment_date: event.target.value,
                      })
                    }
                  />
                </label>
              </div>

              <label>
                Remarks
                <textarea
                  rows={2}
                  value={wageForm.remarks}
                  onChange={(event) =>
                    setWageForm({
                      ...wageForm,
                      remarks: event.target.value,
                    })
                  }
                />
              </label>

              <p className="wk-hint">
                Gross wage = total recorded work units × worker daily wage.
                A wage record can be generated only once for the same worker
                and exact period.
              </p>

              {error && <p className="wk-form-error">{error}</p>}

              <div className="wk-form-actions">
                <button
                  type="button"
                  className="wk-btn wk-btn-outline"
                  disabled={busy}
                  onClick={() => setWageDialog(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="wk-btn wk-btn-primary"
                  disabled={busy}
                >
                  {busy
                    ? "Saving..."
                    : editingWage
                      ? "Update payment"
                      : "Generate wage record"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
