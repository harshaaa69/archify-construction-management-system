
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock3,
  MapPin,
  RefreshCw,
  Search,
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
import "./milestones.css";

type Milestone = {
  id: string;
  project_id: string;
  status: "not_started" | "in_progress" | "completed" | "on_hold";
  progress_percentage: number;
  due_date: string | null;
};

type SiteUpdate = {
  id: string;
  project_id: string;
};

type ProjectProgress = {
  project: Project;
  milestones: Milestone[];
  siteUpdates: SiteUpdate[];
  error: string | null;
};

function localToday() {
  const now = new Date();

  return new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}

function readable(value: string) {
  return value
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getErrorMessage(data: unknown, fallback: string) {
  if (!data || typeof data !== "object" || !("detail" in data)) {
    return fallback;
  }

  const detail = data.detail;

  if (typeof detail === "string") return detail;

  if (Array.isArray(detail)) {
    return detail
      .map((item: unknown) => {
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

async function api<T>(endpoint: string, token: string): Promise<T> {
  const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");

  if (!base) {
    throw new Error("NEXT_PUBLIC_API_URL is not configured.");
  }

  let response: Response;

  try {
    response = await fetch(`${base}${endpoint}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });
  } catch {
    throw new Error("Unable to connect to FastAPI.");
  }

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      getErrorMessage(data, `Request failed (${response.status})`),
    );
  }

  return data as T;
}

function getProjectSummary(item: ProjectProgress) {
  const total = item.milestones.length;

  const completed = item.milestones.filter(
    (milestone) => milestone.status === "completed",
  ).length;

  const active = item.milestones.filter(
    (milestone) => milestone.status === "in_progress",
  ).length;

  const overdue = item.milestones.filter(
    (milestone) =>
      milestone.due_date !== null &&
      milestone.due_date < localToday() &&
      milestone.status !== "completed",
  ).length;

  const average = total
    ? Math.round(
        item.milestones.reduce(
          (sum, milestone) =>
            sum + milestone.progress_percentage,
          0,
        ) / total,
      )
    : 0;

  return {
    total,
    completed,
    active,
    overdue,
    average,
    updates: item.siteUpdates.length,
  };
}

export default function MilestonesPage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [records, setRecords] = useState<ProjectProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<
    "all" | "active" | "completed" | "overdue"
  >("all");

  const loadProjects = useCallback(async (token: string) => {
    const projects = await getProjects(token);

    const results = await Promise.all(
      projects.map(async (project): Promise<ProjectProgress> => {
        const [milestoneResult, siteResult] = await Promise.allSettled([
          api<Milestone[]>(
            `/projects/${project.id}/milestones`,
            token,
          ),
          api<SiteUpdate[]>(
            `/projects/${project.id}/site-updates`,
            token,
          ),
        ]);

        const failures = [
          milestoneResult.status === "rejected"
            ? milestoneResult.reason
            : null,
          siteResult.status === "rejected"
            ? siteResult.reason
            : null,
        ].filter((reason) => reason !== null);

        return {
          project,
          milestones:
            milestoneResult.status === "fulfilled"
              ? milestoneResult.value
              : [],
          siteUpdates:
            siteResult.status === "fulfilled"
              ? siteResult.value
              : [],
          error: failures.length
            ? failures
                .map((reason) =>
                  reason instanceof Error
                    ? reason.message
                    : "Unable to load progress",
                )
                .join("; ")
            : null,
        };
      }),
    );

    return results;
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

      setUser(storedUser);

      try {
        const data = await loadProjects(token);
        if (active) setRecords(data);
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
  }, [router, loadProjects]);

  async function refresh() {
    const token = getAccessToken();
    if (!token) return;

    setRefreshing(true);
    setError("");

    try {
      const data = await loadProjects(token);
      setRecords(data);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to refresh milestones",
      );
    } finally {
      setRefreshing(false);
    }
  }

  const totals = useMemo(() => {
    return records.reduce(
      (result, item) => {
        if (item.error) return result;

        const summary = getProjectSummary(item);

        return {
          milestones: result.milestones + summary.total,
          completed: result.completed + summary.completed,
          active: result.active + summary.active,
          overdue: result.overdue + summary.overdue,
          updates: result.updates + summary.updates,
        };
      },
      {
        milestones: 0,
        completed: 0,
        active: 0,
        overdue: 0,
        updates: 0,
      },
    );
  }, [records]);

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase();

    return records.filter((item) => {
      const matchesSearch =
        item.project.name.toLowerCase().includes(query) ||
        item.project.location.toLowerCase().includes(query);

      if (!matchesSearch) return false;

      if (filter === "all") return true;
      if (item.error) return false;

      const summary = getProjectSummary(item);

      if (filter === "active") return summary.active > 0;
      if (filter === "overdue") return summary.overdue > 0;

      return (
        summary.total > 0 &&
        summary.completed === summary.total
      );
    });
  }, [records, search, filter]);

  if (!user) return null;

  return (
    <div className="ms-screen">
      <Sidebar role={user.role} />

      <div className="ms-main">
        <Topbar user={user} />

        <main className="ms-content">
          <header className="ms-heading">
            <div>
              <p className="ms-eyebrow">
                PROJECT OPERATIONS / CONSTRUCTION PROGRESS
              </p>
              <h1>Milestones & progress.</h1>
              <p>
                Track construction stages and site activity
                across your projects.
              </p>
            </div>

            <button
              type="button"
              className="ms-button ms-secondary"
              disabled={loading || refreshing}
              onClick={() => void refresh()}
            >
              <RefreshCw
                size={16}
                className={refreshing ? "ms-spin" : ""}
              />
              {refreshing ? "Refreshing..." : "Refresh"}
            </button>
          </header>

          {error && (
            <div className="ms-alert" role="alert">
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

          <section className="ms-stats">
            <article>
              <span>Total milestones</span>
              <strong>{totals.milestones}</strong>
              <small>Recorded construction stages</small>
            </article>

            <article>
              <span>In progress</span>
              <strong>{totals.active}</strong>
              <small>Active milestones</small>
            </article>

            <article>
              <span>Completed</span>
              <strong>{totals.completed}</strong>
              <small>Finished milestones</small>
            </article>

            <article className="ms-stat-dark">
              <span>Overdue milestones</span>
              <strong>{totals.overdue}</strong>
              <small>Past due and not completed</small>
            </article>
          </section>

          <section className="ms-panel">
            <div className="ms-panel-header">
              <div>
                <p className="ms-eyebrow">PROJECT PROGRESS</p>
                <h2>Construction schedules</h2>
                <p>
                  Open a project to manage its milestones and
                  site updates.
                </p>
              </div>

              <span className="ms-count">
                {filteredRecords.length} projects
              </span>
            </div>

            <div className="ms-toolbar">
              <div className="ms-search">
                <Search size={17} />
                <input
                  type="search"
                  aria-label="Search projects"
                  placeholder="Search projects or locations..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>

              <select
                aria-label="Filter project milestones"
                value={filter}
                onChange={(event) =>
                  setFilter(
                    event.target.value as
                      | "all"
                      | "active"
                      | "completed"
                      | "overdue",
                  )
                }
              >
                <option value="all">All projects</option>
                <option value="active">In progress</option>
                <option value="completed">All completed</option>
                <option value="overdue">Has overdue work</option>
              </select>
            </div>

            {loading ? (
              <div className="ms-empty">
                Loading construction milestones...
              </div>
            ) : filteredRecords.length === 0 ? (
              <div className="ms-empty">
                <ClipboardList size={31} />
                <h3>
                  {records.length === 0
                    ? "No projects available"
                    : "No matching projects"}
                </h3>
                <p>
                  {records.length === 0
                    ? "Projects assigned to your account will appear here."
                    : "Try a different search or status filter."}
                </p>
              </div>
            ) : (
              <div className="ms-grid">
                {filteredRecords.map((item) => {
                  const summary = getProjectSummary(item);

                  return (
                    <article
                      key={item.project.id}
                      className="ms-project-card"
                    >
                      <div className="ms-card-header">
                        <div className="ms-project-icon">
                          <ClipboardList size={22} />
                        </div>

                        <span className="ms-project-status">
                          {readable(item.project.status)}
                        </span>
                      </div>

                      <h3>{item.project.name}</h3>

                      <p className="ms-project-location">
                        <MapPin size={14} />
                        {item.project.location}
                      </p>

                      {item.error ? (
                        <div className="ms-card-error">
                          <AlertCircle size={16} />
                          Unable to load some progress records.
                        </div>
                      ) : (
                        <>
                          <div className="ms-progress-header">
                            <span>Average milestone progress</span>
                            <strong>{summary.average}%</strong>
                          </div>

                          <div
                            className="ms-progress-track"
                            role="progressbar"
                            aria-label={`${item.project.name} milestone progress`}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={summary.average}
                          >
                            <div
                              style={{
                                width: `${summary.average}%`,
                              }}
                            />
                          </div>

                          <div className="ms-card-metrics">
                            <div>
                              <ClipboardList size={15} />
                              <span>
                                <strong>{summary.total}</strong> milestones
                              </span>
                            </div>
                            <div>
                              <CheckCircle2 size={15} />
                              <span>
                                <strong>{summary.completed}</strong> completed
                              </span>
                            </div>
                            <div>
                              <Clock3 size={15} />
                              <span>
                                <strong>{summary.active}</strong> active
                              </span>
                            </div>
                            <div>
                              <CalendarDays size={15} />
                              <span>
                                <strong>{summary.updates}</strong> site updates
                              </span>
                            </div>
                          </div>

                          {summary.overdue > 0 && (
                            <div className="ms-overdue">
                              {summary.overdue} overdue milestone
                              {summary.overdue === 1 ? "" : "s"}
                            </div>
                          )}
                        </>
                      )}

                      <div className="ms-card-footer">
                        <Link
                          href={`/dashboard/projects/${item.project.id}/progress`}
                          className="ms-button ms-primary"
                        >
                          Open milestones
                          <ArrowUpRight size={16} />
                        </Link>

                        <Link
                          href={`/dashboard/projects/${item.project.id}`}
                          className="ms-details-link"
                        >
                          Project details
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <footer className="ms-footer">
            <span>ARCHIFY / CONSTRUCTION MANAGEMENT</span>
            <span>
              Project milestones and site activity
            </span>
          </footer>
        </main>
      </div>
    </div>
  );
}
