"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock3,
  LoaderCircle,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";

import { getCurrentUser, getProject } from "@/lib/api";
import { getAccessToken } from "@/lib/auth-storage";

import type { User } from "@/types/auth";
import type { Project } from "@/types/project";

import "./progress.css";

type MilestoneStatus =
  | "not_started"
  | "in_progress"
  | "on_hold"
  | "completed";

type MilestonePriority = string;

interface Milestone {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  status: MilestoneStatus;
  priority: MilestonePriority;
  progress_percentage: number;
  start_date: string | null;
  due_date: string | null;
  completed_at: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

interface SiteUpdate {
  id: string;
  project_id: string;
  milestone_id: string | null;
  title: string;
  description: string;
  progress_percentage: number;
  image_url: string | null;
  update_date: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

interface MilestoneForm {
  title: string;
  description: string;
  start_date: string;
  due_date: string;
  status: MilestoneStatus;
  progress_percentage: number;
}

interface SiteUpdateForm {
  milestone_id: string;
  title: string;
  description: string;
  progress_percentage: number;
  image_url: string;
  update_date: string;
}

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || ""
).replace(/\/$/, "");

const milestoneInitial: MilestoneForm = {
  title: "",
  description: "",
  start_date: "",
  due_date: "",
  status: "not_started",
  progress_percentage: 0,
};

const siteUpdateInitial: SiteUpdateForm = {
  milestone_id: "",
  title: "",
  description: "",
  progress_percentage: 0,
  image_url: "",
  update_date: "",
};

const statuses: MilestoneStatus[] = [
  "not_started",
  "in_progress",
  "on_hold",
  "completed",
];

function readable(value: string): string {
  return value
    .replaceAll("_", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function dateLabel(value: string | null): string {
  if (!value) return "Not set";

  const date = new Date(`${value.slice(0, 10)}T12:00:00`);

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
}

function today(): string {
  const now = new Date();

  const local = new Date(
    now.getTime() - now.getTimezoneOffset() * 60000,
  );

  return local.toISOString().slice(0, 10);
}

function extractError(data: unknown, fallback: string): string {
  if (
    data &&
    typeof data === "object" &&
    "detail" in data
  ) {
    const detail = (data as { detail: unknown }).detail;

    if (typeof detail === "string") return detail;

    if (Array.isArray(detail)) {
      return detail
        .map((item) =>
          item && typeof item === "object" && "msg" in item
            ? String(item.msg)
            : "Invalid request",
        )
        .join(", ");
    }
  }

  return fallback;
}

async function apiRequest<T>(
  endpoint: string,
  token: string,
  options: RequestInit = {},
): Promise<T> {
  if (!API_URL) {
    throw new Error("NEXT_PUBLIC_API_URL is not configured.");
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      extractError(data, `Request failed (${response.status})`),
    );
  }

  return data as T;
}

export default function ProjectProgressPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const projectId = params.id;

  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState("");
  const [project, setProject] = useState<Project | null>(null);

  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [siteUpdates, setSiteUpdates] = useState<SiteUpdate[]>([]);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [tab, setTab] = useState<"milestones" | "updates">(
    "milestones",
  );

  const [milestoneFormOpen, setMilestoneFormOpen] = useState(false);
  const [editingMilestone, setEditingMilestone] =
    useState<Milestone | null>(null);
  const [milestoneForm, setMilestoneForm] =
    useState<MilestoneForm>(milestoneInitial);

  const [siteFormOpen, setSiteFormOpen] = useState(false);
  const [editingSiteUpdate, setEditingSiteUpdate] =
    useState<SiteUpdate | null>(null);
  const [siteForm, setSiteForm] =
    useState<SiteUpdateForm>(siteUpdateInitial);

  const role = user?.role || "";

  const canCreateMilestone = [
    "civil_engineer",
    "admin",
  ].includes(role);

  const canUpdateMilestone = [
    "architect",
    "civil_engineer",
    "contractor",
    "admin",
  ].includes(role);

  const canDeleteMilestone = [
    "civil_engineer",
    "admin",
  ].includes(role);

  const canCreateSiteUpdate = [
    "architect",
    "civil_engineer",
    "contractor",
    "admin",
  ].includes(role);

  const canDeleteSiteUpdate = [
    "civil_engineer",
    "admin",
  ].includes(role);

  const canEditSiteUpdate = (item: SiteUpdate) =>
    canCreateSiteUpdate &&
    (
      role === "civil_engineer" ||
      role === "admin" ||
      item.created_by === user?.id
    );

  const loadRecords = useCallback(
    async (accessToken: string) => {
      const [milestoneData, siteData] = await Promise.all([
        apiRequest<Milestone[]>(
          `/projects/${projectId}/milestones`,
          accessToken,
        ),
        apiRequest<SiteUpdate[]>(
          `/projects/${projectId}/site-updates`,
          accessToken,
        ),
      ]);

      setMilestones(milestoneData);
      setSiteUpdates(siteData);
    },
    [projectId],
  );

  useEffect(() => {
    let active = true;

    async function initialize() {
      const accessToken = getAccessToken();

      if (!accessToken) {
        router.replace("/login");
        return;
      }

      try {
        const currentUser = await getCurrentUser(accessToken);

        if (!active) return;

        if (!currentUser.is_active) {
          router.replace("/login");
          return;
        }

        if (currentUser.role === "worker") {
          router.replace("/worker");
          return;
        }

        const projectData = await getProject(
          accessToken,
          projectId,
        );

        if (!active) return;

        setUser(currentUser);
        setToken(accessToken);
        setProject(projectData);

        await loadRecords(accessToken);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to open project progress.",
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
  }, [projectId, router, loadRecords]);

  const refresh = async () => {
    if (!token || busy) return;

    setBusy(true);
    setError("");
    setNotice("");

    try {
      await loadRecords(token);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to refresh project progress.",
      );
    } finally {
      setBusy(false);
    }
  };

  const summary = useMemo(() => {
    const total = milestones.length;

    const completed = milestones.filter(
      (item) => item.status === "completed",
    ).length;

    const ongoing = milestones.filter(
      (item) => item.status === "in_progress",
    ).length;

    const average = total
      ? Math.round(
          milestones.reduce(
            (sum, item) =>
              sum + (Number(item.progress_percentage) || 0),
            0,
          ) / total,
        )
      : 0;

    return { total, completed, ongoing, average };
  }, [milestones]);

  const orderedMilestones = useMemo(
    () =>
      [...milestones].sort((a, b) => {
        if (!a.due_date) return 1;
        if (!b.due_date) return -1;
        return a.due_date.localeCompare(b.due_date);
      }),
    [milestones],
  );

  const orderedSiteUpdates = useMemo(
    () =>
      [...siteUpdates].sort((a, b) =>
        b.update_date.localeCompare(a.update_date),
      ),
    [siteUpdates],
  );

  const startMilestone = (item?: Milestone) => {
    setEditingMilestone(item || null);
    setMilestoneForm(
      item
        ? {
            title: item.title,
            description: item.description || "",
            start_date: item.start_date || "",
            due_date: item.due_date || "",
            status: item.status,
            progress_percentage: item.progress_percentage,
          }
        : { ...milestoneInitial },
    );
    setMilestoneFormOpen(true);
    setSiteFormOpen(false);
    setError("");
  };

  const saveMilestone = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!token || busy) return;

    if (
      milestoneForm.start_date &&
      milestoneForm.due_date &&
      milestoneForm.due_date < milestoneForm.start_date
    ) {
      setError("Due date cannot be earlier than start date.");
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");

    const payload = {
      title: milestoneForm.title.trim(),
      description: milestoneForm.description.trim() || null,
      start_date: milestoneForm.start_date || null,
      due_date: milestoneForm.due_date || null,
    };

    try {
      if (editingMilestone) {
        await apiRequest<Milestone>(
          `/projects/${projectId}/milestones/${editingMilestone.id}`,
          token,
          {
            method: "PATCH",
            body: JSON.stringify({
              ...payload,
              status: milestoneForm.status,
              progress_percentage: milestoneForm.progress_percentage,
            }),
          },
        );
      } else {
        await apiRequest<Milestone>(
          `/projects/${projectId}/milestones`,
          token,
          {
            method: "POST",
            body: JSON.stringify(payload),
          },
        );
      }

      await loadRecords(token);
      setMilestoneFormOpen(false);
      setEditingMilestone(null);

      setNotice(
        editingMilestone
          ? "Milestone updated successfully."
          : "Milestone created successfully.",
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save milestone.",
      );
    } finally {
      setBusy(false);
    }
  };

  const deleteMilestone = async (item: Milestone) => {
    if (!token || busy) return;

    if (
      !window.confirm(
        `Delete "${item.title}"? This action cannot be undone.`,
      )
    ) {
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");

    try {
      await apiRequest<void>(
        `/projects/${projectId}/milestones/${item.id}`,
        token,
        { method: "DELETE" },
      );

      await loadRecords(token);
      setNotice("Milestone deleted successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete milestone.",
      );
    } finally {
      setBusy(false);
    }
  };

  const startSiteUpdate = (item?: SiteUpdate) => {
    setEditingSiteUpdate(item || null);
    setSiteForm(
      item
        ? {
            milestone_id: item.milestone_id || "",
            title: item.title,
            description: item.description,
            progress_percentage: item.progress_percentage,
            image_url: item.image_url || "",
            update_date: item.update_date,
          }
        : {
            ...siteUpdateInitial,
            update_date: today(),
          },
    );

    setSiteFormOpen(true);
    setMilestoneFormOpen(false);
    setError("");
  };

  const saveSiteUpdate = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!token || busy) return;

    if (siteForm.update_date > today()) {
      setError("Site update date cannot be in the future.");
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");

    const payload = {
      milestone_id: siteForm.milestone_id || null,
      title: siteForm.title.trim(),
      description: siteForm.description.trim(),
      progress_percentage: siteForm.progress_percentage,
      image_url: siteForm.image_url.trim() || null,
      update_date: siteForm.update_date,
    };

    try {
      if (editingSiteUpdate) {
        await apiRequest<SiteUpdate>(
          `/projects/${projectId}/site-updates/${editingSiteUpdate.id}`,
          token,
          {
            method: "PATCH",
            body: JSON.stringify(payload),
          },
        );
      } else {
        await apiRequest<SiteUpdate>(
          `/projects/${projectId}/site-updates`,
          token,
          {
            method: "POST",
            body: JSON.stringify(payload),
          },
        );
      }

      await loadRecords(token);
      setSiteFormOpen(false);
      setEditingSiteUpdate(null);

      setNotice(
        editingSiteUpdate
          ? "Site update saved successfully."
          : "Site update added successfully.",
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save site update.",
      );
    } finally {
      setBusy(false);
    }
  };

  const deleteSiteUpdate = async (item: SiteUpdate) => {
    if (!token || busy) return;

    if (!window.confirm(`Delete site update "${item.title}"?`)) {
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");

    try {
      await apiRequest<void>(
        `/projects/${projectId}/site-updates/${item.id}`,
        token,
        { method: "DELETE" },
      );

      await loadRecords(token);
      setNotice("Site update deleted successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete site update.",
      );
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <main className="pg-loading">
        <LoaderCircle className="pg-spin" size={30} />
        <p>Loading project progress...</p>
      </main>
    );
  }

  if (!project || !user) {
    return (
      <main className="pg-loading">
        <h1>Project progress unavailable</h1>
        <p>{error || "Unable to access this project."}</p>
        <Link href="/dashboard/projects">Back to projects</Link>
      </main>
    );
  }

  return (
    <main className="pg-page">
      <div className="pg-shell">
        <header className="pg-header">
          <Link
            href={`/dashboard/projects/${projectId}`}
            className="pg-back"
          >
            <ArrowLeft size={17} />
            Project details
          </Link>

          <button
            type="button"
            className="pg-button"
            onClick={() => void refresh()}
            disabled={busy}
          >
            <RefreshCw
              size={16}
              className={busy ? "pg-spin" : ""}
            />
            Refresh
          </button>
        </header>

        <section className="pg-hero">
          <div>
            <span className="pg-overline">
              ARCHIFY / CONSTRUCTION PROGRESS
            </span>
            <h1>{project.name}</h1>

            <p>
              <MapPin size={15} />
              {project.location || "Location not specified"}
            </p>

            <span className="pg-role">
              Viewing as {readable(role)}
            </span>
          </div>

          <div className="pg-hero-symbol">
            <ClipboardList size={39} strokeWidth={1.25} />
          </div>
        </section>

        {error && (
          <div className="pg-alert pg-alert-error" role="alert">
            {error}
            <button type="button" onClick={() => setError("")}>
              <X size={16} />
            </button>
          </div>
        )}

        {notice && (
          <div className="pg-alert pg-alert-success" role="status">
            <CheckCircle2 size={17} />
            {notice}
            <button type="button" onClick={() => setNotice("")}>
              <X size={16} />
            </button>
          </div>
        )}

        <section className="pg-stats">
          <article>
            <span>Total milestones</span>
            <strong>{summary.total}</strong>
            <p>Project work stages</p>
          </article>

          <article>
            <span>In progress</span>
            <strong>{summary.ongoing}</strong>
            <p>Currently active milestones</p>
          </article>

          <article>
            <span>Completed</span>
            <strong>{summary.completed}</strong>
            <p>Finished milestones</p>
          </article>

          <article className="pg-stat-dark">
            <span>Average milestone progress</span>
            <strong>{summary.average}%</strong>
            <div className="pg-track">
              <div style={{ width: `${summary.average}%` }} />
            </div>
          </article>
        </section>

        <section className="pg-workspace">
          <div className="pg-toolbar">
            <div className="pg-tabs">
              <button
                type="button"
                className={tab === "milestones" ? "active" : ""}
                onClick={() => {
                  setTab("milestones");
                  setSiteFormOpen(false);
                }}
              >
                Milestones
                <span>{milestones.length}</span>
              </button>

              <button
                type="button"
                className={tab === "updates" ? "active" : ""}
                onClick={() => {
                  setTab("updates");
                  setMilestoneFormOpen(false);
                }}
              >
                Site updates
                <span>{siteUpdates.length}</span>
              </button>
            </div>

            {tab === "milestones" && canCreateMilestone && (
              <button
                type="button"
                className="pg-primary"
                onClick={() => startMilestone()}
              >
                <Plus size={16} />
                New milestone
              </button>
            )}

            {tab === "updates" && canCreateSiteUpdate && (
              <button
                type="button"
                className="pg-primary"
                onClick={() => startSiteUpdate()}
              >
                <Plus size={16} />
                Add site update
              </button>
            )}
          </div>

          {milestoneFormOpen && tab === "milestones" && (
            <form className="pg-form" onSubmit={saveMilestone}>
              <div className="pg-form-heading">
                <h2>
                  {editingMilestone
                    ? "Edit milestone"
                    : "Create milestone"}
                </h2>

                <button
                  type="button"
                  onClick={() => setMilestoneFormOpen(false)}
                  aria-label="Close milestone form"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="pg-form-grid">
                <label className="pg-full">
                  Milestone title
                  <input
                    value={milestoneForm.title}
                    minLength={2}
                    maxLength={200}
                    required
                    onChange={(event) =>
                      setMilestoneForm((previous) => ({
                        ...previous,
                        title: event.target.value,
                      }))
                    }
                    placeholder="Foundation construction"
                  />
                </label>

                <label className="pg-full">
                  Description
                  <textarea
                    rows={3}
                    value={milestoneForm.description}
                    onChange={(event) =>
                      setMilestoneForm((previous) => ({
                        ...previous,
                        description: event.target.value,
                      }))
                    }
                    placeholder="Describe the milestone"
                  />
                </label>

                <label>
                  Start date
                  <input
                    type="date"
                    value={milestoneForm.start_date}
                    onChange={(event) =>
                      setMilestoneForm((previous) => ({
                        ...previous,
                        start_date: event.target.value,
                      }))
                    }
                  />
                </label>

                <label>
                  Due date
                  <input
                    type="date"
                    value={milestoneForm.due_date}
                    onChange={(event) =>
                      setMilestoneForm((previous) => ({
                        ...previous,
                        due_date: event.target.value,
                      }))
                    }
                  />
                </label>

                {editingMilestone && (
                  <>
                    <label>
                      Status
                      <select
                        value={milestoneForm.status}
                        onChange={(event) =>
                          setMilestoneForm((previous) => ({
                            ...previous,
                            status: event.target
                              .value as MilestoneStatus,
                          }))
                        }
                      >
                        {statuses.map((status) => (
                          <option key={status} value={status}>
                            {readable(status)}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label>
                      Progress percentage
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={milestoneForm.progress_percentage}
                        onChange={(event) =>
                          setMilestoneForm((previous) => ({
                            ...previous,
                            progress_percentage: Number(
                              event.target.value,
                            ),
                          }))
                        }
                      />
                    </label>
                  </>
                )}
              </div>

              <div className="pg-form-actions">
                <button
                  type="button"
                  className="pg-button"
                  onClick={() => setMilestoneFormOpen(false)}
                >
                  Cancel
                </button>

                <button
                  className="pg-primary"
                  type="submit"
                  disabled={busy}
                >
                  {busy ? "Saving..." : "Save milestone"}
                </button>
              </div>
            </form>
          )}

          {siteFormOpen && tab === "updates" && (
            <form className="pg-form" onSubmit={saveSiteUpdate}>
              <div className="pg-form-heading">
                <h2>
                  {editingSiteUpdate
                    ? "Edit site update"
                    : "New site update"}
                </h2>

                <button
                  type="button"
                  onClick={() => setSiteFormOpen(false)}
                  aria-label="Close site update form"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="pg-form-grid">
                <label className="pg-full">
                  Title
                  <input
                    required
                    minLength={2}
                    maxLength={200}
                    value={siteForm.title}
                    onChange={(event) =>
                      setSiteForm((previous) => ({
                        ...previous,
                        title: event.target.value,
                      }))
                    }
                    placeholder="Foundation work update"
                  />
                </label>

                <label className="pg-full">
                  Description
                  <textarea
                    required
                    minLength={2}
                    rows={4}
                    value={siteForm.description}
                    onChange={(event) =>
                      setSiteForm((previous) => ({
                        ...previous,
                        description: event.target.value,
                      }))
                    }
                    placeholder="Describe the work completed"
                  />
                </label>

                <label>
                  Related milestone
                  <select
                    value={siteForm.milestone_id}
                    onChange={(event) =>
                      setSiteForm((previous) => ({
                        ...previous,
                        milestone_id: event.target.value,
                      }))
                    }
                  >
                    <option value="">General site update</option>

                    {milestones.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.title}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Update date
                  <input
                    type="date"
                    required
                    max={today()}
                    value={siteForm.update_date}
                    onChange={(event) =>
                      setSiteForm((previous) => ({
                        ...previous,
                        update_date: event.target.value,
                      }))
                    }
                  />
                </label>

                <label>
                  Progress percentage
                  <input
                    type="number"
                    min={0}
                    max={100}
                    required
                    value={siteForm.progress_percentage}
                    onChange={(event) =>
                      setSiteForm((previous) => ({
                        ...previous,
                        progress_percentage: Number(
                          event.target.value,
                        ),
                      }))
                    }
                  />
                </label>

                <label>
                  Image URL (optional)
                  <input
                    maxLength={500}
                    value={siteForm.image_url}
                    onChange={(event) =>
                      setSiteForm((previous) => ({
                        ...previous,
                        image_url: event.target.value,
                      }))
                    }
                    placeholder="https://..."
                  />
                </label>
              </div>

              <div className="pg-form-actions">
                <button
                  type="button"
                  className="pg-button"
                  onClick={() => setSiteFormOpen(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="pg-primary"
                  disabled={busy}
                >
                  {busy ? "Saving..." : "Save site update"}
                </button>
              </div>
            </form>
          )}

          {tab === "milestones" && (
            <div className="pg-section">
              <div className="pg-section-header">
                <div>
                  <span className="pg-overline">WORK SCHEDULE</span>
                  <h2>Project milestones</h2>
                  <p>
                    Track scheduled construction stages and completion.
                  </p>
                </div>
              </div>

              {orderedMilestones.length === 0 ? (
                <div className="pg-empty">
                  <ClipboardList size={29} />
                  <h3>No milestones recorded</h3>
                  <p>
                    Milestones added to this project will appear here.
                  </p>
                </div>
              ) : (
                <div className="pg-card-grid">
                  {orderedMilestones.map((item) => (
                    <article className="pg-card" key={item.id}>
                      <div className="pg-card-top">
                        <span
                          className={`pg-status pg-status-${item.status}`}
                        >
                          {readable(item.status)}
                        </span>

                        <span className="pg-priority">
                          {readable(item.priority)} priority
                        </span>
                      </div>

                      <h3>{item.title}</h3>
                      <p className="pg-description">
                        {item.description || "No description provided."}
                      </p>

                      <div className="pg-card-progress">
                        <div>
                          <span>Progress</span>
                          <strong>{item.progress_percentage}%</strong>
                        </div>

                        <div className="pg-track">
                          <div
                            style={{
                              width: `${item.progress_percentage}%`,
                            }}
                          />
                        </div>
                      </div>

                      <div className="pg-card-meta">
                        <span>
                          <CalendarDays size={15} />
                          Start: {dateLabel(item.start_date)}
                        </span>

                        <span>
                          <Clock3 size={15} />
                          Due: {dateLabel(item.due_date)}
                        </span>
                      </div>

                      {(canUpdateMilestone || canDeleteMilestone) && (
                        <div className="pg-card-actions">
                          {canUpdateMilestone && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => startMilestone(item)}
                            >
                              <Pencil size={15} />
                              Edit
                            </button>
                          )}

                          {canDeleteMilestone && (
                            <button
                              type="button"
                              className="pg-danger"
                              disabled={busy}
                              onClick={() =>
                                void deleteMilestone(item)
                              }
                            >
                              <Trash2 size={15} />
                              Delete
                            </button>
                          )}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "updates" && (
            <div className="pg-section">
              <div className="pg-section-header">
                <div>
                  <span className="pg-overline">
                    CONSTRUCTION ACTIVITY
                  </span>
                  <h2>Site progress updates</h2>
                  <p>
                    Recorded construction activities and site progress.
                  </p>
                </div>
              </div>

              {orderedSiteUpdates.length === 0 ? (
                <div className="pg-empty">
                  <ClipboardList size={29} />
                  <h3>No site updates yet</h3>
                  <p>
                    Construction progress reports will appear here.
                  </p>
                </div>
              ) : (
                <div className="pg-updates">
                  {orderedSiteUpdates.map((item) => {
                    const relatedMilestone = milestones.find(
                      (milestone) =>
                        milestone.id === item.milestone_id,
                    );

                    return (
                      <article
                        className="pg-update-card"
                        key={item.id}
                      >
                        <div className="pg-update-date">
                          <CalendarDays size={16} />
                          {dateLabel(item.update_date)}
                        </div>

                        <div className="pg-update-body">
                          <div className="pg-card-top">
                            <span className="pg-overline">
                              SITE PROGRESS
                            </span>

                            <strong>
                              {item.progress_percentage}%
                            </strong>
                          </div>

                          <h3>{item.title}</h3>
                          <p>{item.description}</p>

                          {relatedMilestone && (
                            <span className="pg-related">
                              Milestone: {relatedMilestone.title}
                            </span>
                          )}

                          {item.image_url && (
                            <a
                              className="pg-image-link"
                              href={item.image_url}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              View site image
                            </a>
                          )}

                          {(canEditSiteUpdate(item) ||
                            canDeleteSiteUpdate) && (
                            <div className="pg-card-actions">
                              {canEditSiteUpdate(item) && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    startSiteUpdate(item)
                                  }
                                >
                                  <Pencil size={15} />
                                  Edit
                                </button>
                              )}

                              {canDeleteSiteUpdate && (
                                <button
                                  type="button"
                                  className="pg-danger"
                                  disabled={busy}
                                  onClick={() =>
                                    void deleteSiteUpdate(item)
                                  }
                                >
                                  <Trash2 size={15} />
                                  Delete
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>

        <footer className="pg-footer">
          <span>ARCHIFY / PROJECT EXECUTION</span>
          <span>Milestones & Site Updates</span>
        </footer>
      </div>
    </main>
  );
}