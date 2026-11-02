
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowUpRight,
  Bell,
  BellRing,
  Check,
  CheckCheck,
  ChevronRight,
  ClipboardCheck,
  Layers3,
  MessageSquare,
  Package,
  RefreshCw,
  Search,
  Users,
  Wallet,
  X,
} from "lucide-react";

import Sidebar from "@/components/dashboard/sidebar";
import Topbar from "@/components/dashboard/topbar";
import {
  clearSession,
  getAccessToken,
  getStoredUser,
} from "@/lib/auth-storage";
import type { User } from "@/types/auth";

import "../dashboard.css";
import "./notifications.css";

type NotificationType =
  | "general"
  | "project"
  | "building_plan"
  | "milestone"
  | "material"
  | "attendance"
  | "wage"
  | "consultation";

type Notification = {
  id: string;
  user_id: string;
  project_id: string | null;
  type: NotificationType;
  title: string;
  message: string;
  related_entity_id: string | null;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
};

type Filter = "all" | "unread" | "read";

const categories: { value: NotificationType | "all"; label: string }[] = [
  { value: "all", label: "All categories" },
  { value: "general", label: "General" },
  { value: "project", label: "Projects" },
  { value: "building_plan", label: "Building plans" },
  { value: "milestone", label: "Milestones" },
  { value: "material", label: "Materials" },
  { value: "attendance", label: "Attendance" },
  { value: "wage", label: "Wages" },
  { value: "consultation", label: "Consultations" },
];

function categoryName(value: NotificationType) {
  return categories.find((item) => item.value === value)?.label ?? "General";
}

function dateLabel(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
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
  endpoint: string,
  token: string,
  options: RequestInit = {},
): Promise<T> {
  const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");

  if (!base) {
    throw new Error("NEXT_PUBLIC_API_URL is not configured.");
  }

  let response: Response;

  try {
    response = await fetch(`${base}${endpoint}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
      cache: "no-store",
    });
  } catch {
    throw new Error("Unable to connect to FastAPI. Check the backend.");
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      getErrorMessage(data, `Request failed (${response.status})`),
    );
  }

  return data as T;
}

function NotificationIcon({ type }: { type: NotificationType }) {
  switch (type) {
    case "project":
      return <Layers3 size={19} />;
    case "building_plan":
      return <ClipboardCheck size={19} />;
    case "milestone":
      return <CheckCheck size={19} />;
    case "material":
      return <Package size={19} />;
    case "attendance":
      return <Users size={19} />;
    case "wage":
      return <Wallet size={19} />;
    case "consultation":
      return <MessageSquare size={19} />;
    default:
      return <Bell size={19} />;
  }
}

function notificationDestination(item: Notification) {
  if (!item.project_id) return null;

  const id = encodeURIComponent(item.project_id);

  switch (item.type) {
    case "project":
      return {
        href: `/dashboard/projects/${id}`,
        label: "View project",
      };
    case "building_plan":
      return {
        href: "/dashboard/plans",
        label: "Building plans",
      };
    case "milestone":
      return {
        href: `/dashboard/projects/${id}/progress`,
        label: "Project progress",
      };
    case "material":
      return {
        href: "/dashboard/materials",
        label: "Materials",
      };
    case "attendance":
      return {
        href: "/dashboard/workers",
        label: "Worker attendance",
      };
    case "wage":
      return {
        href: "/dashboard/payments",
        label: "Payments",
      };
    case "consultation":
      return {
        href: "/dashboard/consultations",
        label: "Consultations",
      };
    default:
      return {
        href: `/dashboard/projects/${id}`,
        label: "View project",
      };
  }
}

export default function NotificationsPage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const [filter, setFilter] = useState<Filter>("all");
  const [category, setCategory] = useState<NotificationType | "all">("all");
  const [search, setSearch] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadNotifications = useCallback(async (token: string) => {
    return api<Notification[]>("/notifications", token);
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
        const data = await loadNotifications(token);

        if (active) {
          setNotifications(data);
        }
      } catch (reason) {
        if (active) {
          setError(
            reason instanceof Error
              ? reason.message
              : "Unable to load notifications",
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
  }, [router, loadNotifications]);

  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.is_read).length,
    [notifications],
  );

  const readCount = notifications.length - unreadCount;

  const filteredNotifications = useMemo(() => {
    const query = search.trim().toLowerCase();

    return notifications
      .filter((item) => {
        const matchesStatus =
          filter === "all" ||
          (filter === "unread" ? !item.is_read : item.is_read);

        const matchesCategory =
          category === "all" || item.type === category;

        const matchesSearch =
          !query ||
          item.title.toLowerCase().includes(query) ||
          item.message.toLowerCase().includes(query);

        return matchesStatus && matchesCategory && matchesSearch;
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }, [notifications, filter, category, search]);

  async function refresh() {
    const token = getAccessToken();
    if (!token) return;

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const data = await loadNotifications(token);
      setNotifications(data);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to refresh notifications",
      );
    } finally {
      setLoading(false);
    }
  }

  async function markRead(id: string) {
    const token = getAccessToken();
    if (!token || busyId || markingAll) return;

    setBusyId(id);
    setError("");
    setSuccess("");

    try {
      const updated = await api<Notification>(
        `/notifications/${id}/read`,
        token,
        { method: "PATCH" },
      );

      setNotifications((current) =>
        current.map((item) => (item.id === id ? updated : item)),
      );

      setSuccess("Notification marked as read.");
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to mark notification as read",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function markAllRead() {
    const token = getAccessToken();
    if (!token || unreadCount === 0 || markingAll || busyId) return;

    setMarkingAll(true);
    setError("");
    setSuccess("");

    try {
      await api<void>("/notifications/read-all", token, {
        method: "PATCH",
      });

      const updated = await loadNotifications(token);
      setNotifications(updated);
      setSuccess("All notifications marked as read.");
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to mark all notifications as read",
      );
    } finally {
      setMarkingAll(false);
    }
  }

  if (!user) return null;

  return (
    <div className="nt-screen">
      <Sidebar role={user.role} />

      <div className="nt-main">
        <Topbar user={user} />

        <main className="nt-content">
          <header className="nt-heading">
            <div>
              <p className="nt-eyebrow">WORKSPACE / ACTIVITY CENTRE</p>
              <h1>Notifications.</h1>
              <p>
                Stay updated on project activity, consultations,
                materials and payments.
              </p>
            </div>

            <div className="nt-heading-actions">
              <button
                type="button"
                className="nt-button nt-secondary"
                disabled={loading || markingAll || Boolean(busyId)}
                onClick={() => void refresh()}
              >
                <RefreshCw size={16} />
                Refresh
              </button>

              <button
                type="button"
                className="nt-button nt-primary"
                disabled={
                  unreadCount === 0 ||
                  loading ||
                  markingAll ||
                  Boolean(busyId)
                }
                onClick={() => void markAllRead()}
              >
                <CheckCheck size={16} />
                {markingAll ? "Updating..." : "Mark all read"}
              </button>
            </div>
          </header>

          {error && (
            <div className="nt-alert nt-error" role="alert">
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
            <div className="nt-alert nt-success" role="status">
              <Check size={17} />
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

          <div className="nt-stats">
            <div className="nt-stat">
              <span>Total notifications</span>
              <strong>{notifications.length}</strong>
              <small>All activity updates</small>
            </div>

            <div className="nt-stat nt-stat-highlight">
              <span>Unread notifications</span>
              <strong>{unreadCount}</strong>
              <small>Updates awaiting review</small>
            </div>

            <div className="nt-stat">
              <span>Read notifications</span>
              <strong>{readCount}</strong>
              <small>Previously reviewed updates</small>
            </div>
          </div>

          <section className="nt-panel">
            <div className="nt-panel-heading">
              <div>
                <p className="nt-eyebrow">YOUR INBOX</p>
                <h2>Activity feed</h2>
                <p>Notifications sent to your ARCHIFY account.</p>
              </div>

              <span className="nt-result-count">
                {filteredNotifications.length} records
              </span>
            </div>

            <div className="nt-toolbar">
              <div className="nt-search">
                <Search size={17} />
                <input
                  type="search"
                  aria-label="Search notifications"
                  placeholder="Search notifications..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>

              <select
                aria-label="Filter by category"
                value={category}
                onChange={(event) =>
                  setCategory(
                    event.target.value as NotificationType | "all",
                  )
                }
              >
                {categories.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="nt-tabs">
              <button
                type="button"
                className={filter === "all" ? "active" : ""}
                onClick={() => setFilter("all")}
              >
                All <span>{notifications.length}</span>
              </button>

              <button
                type="button"
                className={filter === "unread" ? "active" : ""}
                onClick={() => setFilter("unread")}
              >
                Unread <span>{unreadCount}</span>
              </button>

              <button
                type="button"
                className={filter === "read" ? "active" : ""}
                onClick={() => setFilter("read")}
              >
                Read <span>{readCount}</span>
              </button>
            </div>

            {loading ? (
              <div className="nt-empty">Loading notifications...</div>
            ) : filteredNotifications.length === 0 ? (
              <div className="nt-empty">
                <Bell size={30} />
                <h3>
                  {notifications.length === 0
                    ? "No notifications yet"
                    : "No matching notifications"}
                </h3>
                <p>
                  {notifications.length === 0
                    ? "Project activity updates will appear here."
                    : "Try another category, search term or status filter."}
                </p>
              </div>
            ) : (
              <div className="nt-list">
                {filteredNotifications.map((item) => {
                  const destination = notificationDestination(item);

                  return (
                    <article
                      className={`nt-item ${item.is_read ? "read" : "unread"}`}
                      key={item.id}
                    >
                      <div className={`nt-item-icon nt-icon-${item.type}`}>
                        <NotificationIcon type={item.type} />
                      </div>

                      <div className="nt-item-content">
                        <div className="nt-item-top">
                          <div className="nt-item-badges">
                            <span className="nt-category">
                              {categoryName(item.type)}
                            </span>
                            {!item.is_read && (
                              <span className="nt-unread-label">
                                <span className="nt-unread-dot" />
                                New
                              </span>
                            )}
                          </div>

                          <time dateTime={item.created_at}>
                            {dateLabel(item.created_at)}
                          </time>
                        </div>

                        <h3>{item.title}</h3>
                        <p>{item.message}</p>

                        <div className="nt-item-actions">
                          {destination && (
                            <Link href={destination.href}>
                              {destination.label}
                              <ArrowUpRight size={14} />
                            </Link>
                          )}

                          {!item.is_read && (
                            <button
                              type="button"
                              disabled={
                                markingAll || busyId === item.id
                              }
                              onClick={() => void markRead(item.id)}
                            >
                              <Check size={15} />
                              {busyId === item.id
                                ? "Updating..."
                                : "Mark as read"}
                            </button>
                          )}

                          {item.is_read && (
                            <span className="nt-read-state">
                              <CheckCheck size={14} />
                              Read
                            </span>
                          )}
                        </div>
                      </div>

                      {destination && (
                        <Link
                          className="nt-item-arrow"
                          href={destination.href}
                          aria-label={`Open ${destination.label}`}
                        >
                          <ChevronRight size={19} />
                        </Link>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <div className="nt-footer-note">
            <BellRing size={16} />
            Notifications are generated by project actions and displayed
            after refreshing this page.
          </div>
        </main>
      </div>
    </div>
  );
}
