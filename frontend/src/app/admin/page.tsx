"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  HardHat,
  LoaderCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  UserRoundCheck,
  UserRoundX,
} from "lucide-react";

import { getCurrentUser } from "@/lib/api";
import { getAccessToken } from "@/lib/auth-storage";
import type { User } from "@/types/auth";

import "./admin.css";

interface AdminStatistics {
  total_users: number;
  active_users: number;
  inactive_users: number;
  users_by_role: Record<string, number>;
  total_projects: number;
  projects_by_status: Record<string, number>;
  total_activity_logs: number;
}

interface AdminUser {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: string;
  is_active: boolean;
  is_verified: boolean;
  created_at: string;
}

interface AdminProject {
  id: string;
  name: string;
  location: string;
  project_type: string;
  status: string;
  progress_percentage: number;
  budget: number;
  actual_cost: number;
  client_id: string;
  created_at: string;
}

interface AdminActivityLog {
  id: string;
  admin_id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: string | null;
  created_at: string;
}

interface PaginatedResponse<T> {
  total: number;
  items: T[];
}

type AdminTab = "overview" | "users" | "projects" | "activity";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(
  /\/$/,
  "",
);

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const roles = [
  "client",
  "architect",
  "civil_engineer",
  "contractor",
  "worker",
  "admin",
];

function readable(value: string): string {
  return value
    .replaceAll("_", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

async function adminRequest<T>(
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
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      typeof data?.detail === "string"
        ? data.detail
        : `Request failed (${response.status})`;

    throw new Error(message);
  }

  return data as T;
}

export default function AdminPage() {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState("");
  const [statistics, setStatistics] =
    useState<AdminStatistics | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [projects, setProjects] = useState<AdminProject[]>([]);
  const [logs, setLogs] = useState<AdminActivityLog[]>([]);
  const [userTotal, setUserTotal] = useState(0);
  const [projectTotal, setProjectTotal] = useState(0);
  const [logTotal, setLogTotal] = useState(0);
  const [userOffset, setUserOffset] = useState(0);
  const [projectOffset, setProjectOffset] = useState(0);
  const [logOffset, setLogOffset] = useState(0);
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [projectFilter, setProjectFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadDashboard = useCallback(async (accessToken: string) => {
    const [stats, userData, projectData, logData] =
      await Promise.all([
        adminRequest<AdminStatistics>(
          "/admin/dashboard",
          accessToken,
        ),
        adminRequest<PaginatedResponse<AdminUser>>(
          "/admin/users?limit=50&offset=0",
          accessToken,
        ),
        adminRequest<PaginatedResponse<AdminProject>>(
          "/admin/projects?limit=50&offset=0",
          accessToken,
        ),
        adminRequest<PaginatedResponse<AdminActivityLog>>(
          "/admin/activity-logs?limit=50&offset=0",
          accessToken,
        ),
      ]);

    setStatistics(stats);
    setUsers(userData.items);
    setUserTotal(userData.total);
    setProjects(projectData.items);
    setProjectTotal(projectData.total);
    setLogs(logData.items);
    setLogTotal(logData.total);
    setUserOffset(0);
    setProjectOffset(0);
    setLogOffset(0);
  }, []);

  useEffect(() => {
    let active = true;

    async function initialize() {
      const accessToken = getAccessToken();

      if (!accessToken) {
        setError("Please sign in to access the administrator workspace.");
        setLoading(false);
        return;
      }

      try {
        const currentUser = await getCurrentUser(accessToken);

        if (!active) return;

        if (currentUser.role !== "admin" || !currentUser.is_active) {
          setError("Administrator access is required.");
          setLoading(false);
          return;
        }

        setToken(accessToken);
        setUser(currentUser);

        await loadDashboard(accessToken);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load administrator workspace.",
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
  }, [loadDashboard]);

  const refresh = async () => {
    if (!token || refreshing) return;

    setRefreshing(true);
    setError("");
    setNotice("");

    try {
      await loadDashboard(token);
      setNotice("Dashboard information refreshed.");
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

  const loadMore = async (
    type: "users" | "projects" | "activity",
  ) => {
    if (!token || refreshing) return;

    setRefreshing(true);
    setError("");

    try {
      if (type === "users") {
        const nextOffset = userOffset + 50;
        const result = await adminRequest<
          PaginatedResponse<AdminUser>
        >(`/admin/users?limit=50&offset=${nextOffset}`, token);

        setUsers((previous) => [...previous, ...result.items]);
        setUserOffset(nextOffset);
        setUserTotal(result.total);
      }

      if (type === "projects") {
        const nextOffset = projectOffset + 50;
        const result = await adminRequest<
          PaginatedResponse<AdminProject>
        >(`/admin/projects?limit=50&offset=${nextOffset}`, token);

        setProjects((previous) => [
          ...previous,
          ...result.items,
        ]);
        setProjectOffset(nextOffset);
        setProjectTotal(result.total);
      }

      if (type === "activity") {
        const nextOffset = logOffset + 50;
        const result = await adminRequest<
          PaginatedResponse<AdminActivityLog>
        >(
          `/admin/activity-logs?limit=50&offset=${nextOffset}`,
          token,
        );

        setLogs((previous) => [...previous, ...result.items]);
        setLogOffset(nextOffset);
        setLogTotal(result.total);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load records.",
      );
    } finally {
      setRefreshing(false);
    }
  };

  const changeUserStatus = async (target: AdminUser) => {
    if (!token || updatingId) return;
    if (target.id === user?.id && target.is_active) return;

    const nextStatus = !target.is_active;
    const action = nextStatus ? "activate" : "deactivate";

    if (
      !window.confirm(
        `Are you sure you want to ${action} ${target.full_name}'s account?`,
      )
    ) {
      return;
    }

    setUpdatingId(target.id);
    setError("");
    setNotice("");

    try {
      const updated = await adminRequest<AdminUser>(
        `/admin/users/${target.id}/status`,
        token,
        {
          method: "PATCH",
          body: JSON.stringify({ is_active: nextStatus }),
        },
      );

      setUsers((previous) =>
        previous.map((item) =>
          item.id === updated.id ? updated : item,
        ),
      );

      await loadDashboard(token);
      setNotice(
        `${updated.full_name}'s account was ${
          updated.is_active ? "activated" : "deactivated"
        }.`,
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update account.",
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredUsers = useMemo(() => {
    return users.filter((item) => {
      const matchesRole =
        roleFilter === "all" || item.role === roleFilter;

      const term = search.trim().toLowerCase();

      const matchesSearch =
        !term ||
        item.full_name.toLowerCase().includes(term) ||
        item.email.toLowerCase().includes(term);

      return matchesRole && matchesSearch;
    });
  }, [users, roleFilter, search]);

  const filteredProjects = useMemo(
    () =>
      projects.filter(
        (item) =>
          projectFilter === "all" ||
          item.status === projectFilter,
      ),
    [projects, projectFilter],
  );

  if (loading) {
    return (
      <main className="ad-loading">
        <LoaderCircle className="ad-spin" size={28} />
        <p>Preparing administrator workspace...</p>
      </main>
    );
  }

  if (!user || !statistics) {
    return (
      <main className="ad-loading">
        <AlertCircle size={30} />
        <h1>Unable to open administrator workspace</h1>
        <p>{error || "Administrator access is required."}</p>
        <Link href="/dashboard" className="ad-button ad-button-primary">
          <ArrowLeft size={16} />
          Back to dashboard
        </Link>
      </main>
    );
  }

  const inactiveUsers = statistics.inactive_users;
  const activeProjects =
    (statistics.projects_by_status?.planning || 0) +
    (statistics.projects_by_status?.in_progress || 0) +
    (statistics.projects_by_status?.on_hold || 0);

  return (
    <main className="ad-page">
      <div className="ad-shell">
        <header className="ad-header">
          <Link href="/" className="ad-brand">
            <span className="ad-brand-mark">A.</span>
            <span>ARCHIFY</span>
          </Link>

          <div className="ad-header-actions">
            <span className="ad-admin-label">
              <ShieldCheck size={15} />
              Administrator
            </span>

            <button
              type="button"
              className="ad-button"
              onClick={() => void refresh()}
              disabled={refreshing}
            >
              <RefreshCw
                size={15}
                className={refreshing ? "ad-spin" : ""}
              />
              Refresh
            </button>

            <Link href="/dashboard" className="ad-button">
              <ArrowLeft size={15} />
              Dashboard
            </Link>
          </div>
        </header>

        <section className="ad-intro">
          <div>
            <span className="ad-eyebrow">
              ARCHIFY / SYSTEM ADMINISTRATION
            </span>
            <h1>Administrator workspace<span>.</span></h1>
            <p>
              Monitor the platform, manage accounts and review
              project activity from one place.
            </p>
          </div>

          <div className="ad-profile">
            <div className="ad-avatar">
              {user.full_name
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((part) => part[0])
                .join("")
                .toUpperCase()}
            </div>
            <div>
              <strong>{user.full_name}</strong>
              <span>{user.email}</span>
            </div>
          </div>
        </section>

        {error && (
          <div className="ad-message ad-message-error" role="alert">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {notice && (
          <div className="ad-message ad-message-success" role="status">
            <CheckCircle2 size={18} />
            {notice}
          </div>
        )}

        <section className="ad-stats">
          <article className="ad-stat">
            <div className="ad-stat-top">
              <span>Total users</span>
              <Users size={20} />
            </div>
            <strong>{statistics.total_users.toLocaleString("en-IN")}</strong>
            <p>{statistics.active_users} active accounts</p>
          </article>

          <article className="ad-stat">
            <div className="ad-stat-top">
              <span>Inactive accounts</span>
              <UserRoundX size={20} />
            </div>
            <strong>{inactiveUsers.toLocaleString("en-IN")}</strong>
            <p>Currently deactivated users</p>
          </article>

          <article className="ad-stat">
            <div className="ad-stat-top">
              <span>Total projects</span>
              <BriefcaseBusiness size={20} />
            </div>
            <strong>
              {statistics.total_projects.toLocaleString("en-IN")}
            </strong>
            <p>{activeProjects} active or planned</p>
          </article>

          <article className="ad-stat ad-stat-dark">
            <div className="ad-stat-top">
              <span>Activity records</span>
              <Activity size={20} />
            </div>
            <strong>
              {statistics.total_activity_logs.toLocaleString("en-IN")}
            </strong>
            <p>Recorded administrator actions</p>
          </article>
        </section>

        <nav className="ad-tabs" aria-label="Administrator sections">
          {(
            [
              ["overview", "Overview"],
              ["users", "Users"],
              ["projects", "Projects"],
              ["activity", "Activity logs"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={activeTab === value ? "ad-tab-active" : ""}
              onClick={() => setActiveTab(value)}
            >
              {label}
            </button>
          ))}
        </nav>

        {activeTab === "overview" && (
          <div className="ad-overview-grid">
            <section className="ad-panel">
              <div className="ad-panel-heading">
                <div>
                  <span className="ad-eyebrow">USER DISTRIBUTION</span>
                  <h2>Accounts by role</h2>
                  <p>Registered users across all platform roles.</p>
                </div>
                <Users size={20} />
              </div>

              <div className="ad-distribution">
                {roles.map((role) => {
                  const count = statistics.users_by_role[role] || 0;
                  const percentage = statistics.total_users
                    ? (count / statistics.total_users) * 100
                    : 0;

                  return (
                    <div className="ad-distribution-item" key={role}>
                      <div>
                        <span>{readable(role)}</span>
                        <strong>{count}</strong>
                      </div>
                      <div className="ad-progress-track">
                        <span style={{ width: `${percentage}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="ad-panel">
              <div className="ad-panel-heading">
                <div>
                  <span className="ad-eyebrow">PROJECT ACTIVITY</span>
                  <h2>Projects by status</h2>
                  <p>Current distribution of construction projects.</p>
                </div>
                <HardHat size={20} />
              </div>

              <div className="ad-distribution">
                {Object.entries(statistics.projects_by_status).map(
                  ([projectStatus, count]) => {
                    const percentage = statistics.total_projects
                      ? (count / statistics.total_projects) * 100
                      : 0;

                    return (
                      <div
                        className="ad-distribution-item"
                        key={projectStatus}
                      >
                        <div>
                          <span>{readable(projectStatus)}</span>
                          <strong>{count}</strong>
                        </div>
                        <div className="ad-progress-track">
                          <span style={{ width: `${percentage}%` }} />
                        </div>
                      </div>
                    );
                  },
                )}
              </div>
            </section>

            <section className="ad-panel ad-wide-panel">
              <div className="ad-panel-heading">
                <div>
                  <span className="ad-eyebrow">RECENT ACTIVITY</span>
                  <h2>Administrative actions</h2>
                </div>
                <button
                  type="button"
                  className="ad-text-button"
                  onClick={() => setActiveTab("activity")}
                >
                  View logs <ArrowRight size={15} />
                </button>
              </div>

              {logs.length === 0 ? (
                <div className="ad-empty">No activity logs recorded.</div>
              ) : (
                <div className="ad-activity-list">
                  {logs.slice(0, 5).map((item) => (
                    <div className="ad-activity-item" key={item.id}>
                      <div className="ad-activity-icon">
                        <Clock3 size={17} />
                      </div>
                      <div>
                        <strong>{readable(item.action)}</strong>
                        <p>{item.details || readable(item.entity_type)}</p>
                      </div>
                      <time>{formatDate(item.created_at)}</time>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === "users" && (
          <section className="ad-panel">
            <div className="ad-panel-heading">
              <div>
                <span className="ad-eyebrow">ACCOUNT MANAGEMENT</span>
                <h2>Platform users</h2>
                <p>
                  View user accounts and manage their active status.
                </p>
              </div>
              <span className="ad-count">{userTotal} total</span>
            </div>

            <div className="ad-toolbar">
              <label className="ad-search">
                <Search size={17} />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search loaded users..."
                />
              </label>

              <select
                value={roleFilter}
                onChange={(event) => setRoleFilter(event.target.value)}
                aria-label="Filter users by role"
              >
                <option value="all">All roles</option>
                {roles.map((role) => (
                  <option value={role} key={role}>
                    {readable(role)}
                  </option>
                ))}
              </select>
            </div>

            <div className="ad-table-scroll">
              <table className="ad-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Role</th>
                    <th>Verified</th>
                    <th>Status</th>
                    <th>Registered</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.full_name}</strong>
                        <small>{item.email}</small>
                      </td>
                      <td>{readable(item.role)}</td>
                      <td>
                        {item.is_verified ? "Verified" : "Pending"}
                      </td>
                      <td>
                        <span
                          className={`ad-pill ${
                            item.is_active
                              ? "ad-pill-active"
                              : "ad-pill-inactive"
                          }`}
                        >
                          {item.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td>{formatDate(item.created_at)}</td>
                      <td>
                        <button
                          type="button"
                          className="ad-action-button"
                          disabled={
                            updatingId !== null ||
                            (item.id === user.id && item.is_active)
                          }
                          onClick={() => void changeUserStatus(item)}
                        >
                          {updatingId === item.id ? (
                            <LoaderCircle
                              className="ad-spin"
                              size={14}
                            />
                          ) : item.is_active ? (
                            <UserRoundX size={15} />
                          ) : (
                            <UserRoundCheck size={15} />
                          )}
                          {item.is_active ? "Deactivate" : "Activate"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {filteredUsers.length === 0 && (
              <div className="ad-empty">No matching users found.</div>
            )}

            {users.length < userTotal && (
              <button
                type="button"
                className="ad-load-more"
                disabled={refreshing}
                onClick={() => void loadMore("users")}
              >
                Load more users
              </button>
            )}
          </section>
        )}

        {activeTab === "projects" && (
          <section className="ad-panel">
            <div className="ad-panel-heading">
              <div>
                <span className="ad-eyebrow">PROJECT MONITORING</span>
                <h2>All construction projects</h2>
                <p>Review project progress and financial details.</p>
              </div>
              <span className="ad-count">{projectTotal} total</span>
            </div>

            <div className="ad-toolbar">
              <select
                value={projectFilter}
                onChange={(event) =>
                  setProjectFilter(event.target.value)
                }
                aria-label="Filter projects by status"
              >
                <option value="all">All statuses</option>
                {Object.keys(statistics.projects_by_status).map(
                  (value) => (
                    <option value={value} key={value}>
                      {readable(value)}
                    </option>
                  ),
                )}
              </select>
            </div>

            <div className="ad-table-scroll">
              <table className="ad-table">
                <thead>
                  <tr>
                    <th>Project</th>
                    <th>Status</th>
                    <th>Progress</th>
                    <th>Budget</th>
                    <th>Actual cost</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProjects.map((project) => (
                    <tr key={project.id}>
                      <td>
                        <strong>{project.name}</strong>
                        <small>{project.location}</small>
                      </td>
                      <td>
                        <span className="ad-pill ad-pill-neutral">
                          {readable(project.status)}
                        </span>
                      </td>
                      <td>
                        <div className="ad-table-progress">
                          <span>
                            {Number(project.progress_percentage) || 0}%
                          </span>
                          <div className="ad-progress-track">
                            <span
                              style={{
                                width: `${Math.min(
                                  100,
                                  Math.max(
                                    0,
                                    Number(project.progress_percentage) ||
                                      0,
                                  ),
                                )}%`,
                              }}
                            />
                          </div>
                        </div>
                      </td>
                      <td>{currency.format(Number(project.budget) || 0)}</td>
                      <td>
                        {currency.format(Number(project.actual_cost) || 0)}
                      </td>
                      <td>{formatDate(project.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {filteredProjects.length === 0 && (
              <div className="ad-empty">No matching projects found.</div>
            )}

            {projects.length < projectTotal && (
              <button
                type="button"
                className="ad-load-more"
                disabled={refreshing}
                onClick={() => void loadMore("projects")}
              >
                Load more projects
              </button>
            )}
          </section>
        )}

        {activeTab === "activity" && (
          <section className="ad-panel">
            <div className="ad-panel-heading">
              <div>
                <span className="ad-eyebrow">SYSTEM HISTORY</span>
                <h2>Activity logs</h2>
                <p>Recorded administrator account actions.</p>
              </div>
              <span className="ad-count">{logTotal} records</span>
            </div>

            {logs.length === 0 ? (
              <div className="ad-empty">
                No administrator activity has been recorded.
              </div>
            ) : (
              <div className="ad-activity-list">
                {logs.map((item) => (
                  <div className="ad-activity-item" key={item.id}>
                    <div className="ad-activity-icon">
                      <Activity size={17} />
                    </div>
                    <div>
                      <strong>{readable(item.action)}</strong>
                      <p>{item.details || "No additional details"}</p>
                      <small>
                        {readable(item.entity_type)}
                        {item.entity_id ? ` · ${item.entity_id}` : ""}
                      </small>
                    </div>
                    <time>{formatDate(item.created_at)}</time>
                  </div>
                ))}
              </div>
            )}

            {logs.length < logTotal && (
              <button
                type="button"
                className="ad-load-more"
                disabled={refreshing}
                onClick={() => void loadMore("activity")}
              >
                Load more activity
              </button>
            )}
          </section>
        )}

        <footer className="ad-footer">
          <span>ARCHIFY · SYSTEM ADMINISTRATION</span>
          <span>Administrator access only</span>
        </footer>
      </div>
    </main>
  );
}