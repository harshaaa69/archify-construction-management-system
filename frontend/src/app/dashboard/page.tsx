
"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";

import Sidebar, {
  DashboardIcon,
} from "@/components/dashboard/sidebar";
import Topbar from "@/components/dashboard/topbar";
import { getCurrentUser, getProjects } from "@/lib/api";
import {
  clearSession,
  getAccessToken,
  getStoredUser,
  updateStoredUser,
} from "@/lib/auth-storage";
import type { User } from "@/types/auth";
import type { Project } from "@/types/project";
import "./dashboard.css";

const roleTitles: Record<User["role"], string> = {
  admin: "Administration",
  client: "Client workspace",
  architect: "Design workspace",
  civil_engineer: "Engineering workspace",
  contractor: "Contractor workspace",
  worker: "Worker workspace",
};

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

function formatStatus(status: string) {
  return status.replace(/_/g, " ");
}

function getProgress(value: number) {
  return Math.max(0, Math.min(100, Number(value) || 0));
}

function formatDate(date: string) {
  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Date unavailable";

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

export default function DashboardPage() {
  const router = useRouter();
  const reducedMotion = useReducedMotion();

  const [user, setUser] = useState<User | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [projectError, setProjectError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      const token = getAccessToken();

      if (!token) {
        clearSession();
        router.replace("/login");
        return;
      }

      const stored = getStoredUser();

      if (stored && !cancelled) setUser(stored);

      let currentUser: User;

      try {
        currentUser = await getCurrentUser(token);
      } catch {
        if (!cancelled) {
          clearSession();
          router.replace("/login");
        }
        return;
      }

      if (cancelled) return;

      if (!currentUser.is_active) {
        clearSession();
        router.replace("/login");
        return;
      }

      updateStoredUser(currentUser);
      setUser(currentUser);

      try {
        const data = await getProjects(token);

        if (!cancelled) {
          setProjects(data);
          setProjectError("");
        }
      } catch (error) {
        if (!cancelled) {
          setProjectError(
            error instanceof Error
              ? error.message
              : "Unable to load projects",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    initialize();

    return () => {
      cancelled = true;
    };
  }, [router]);

  async function refreshProjects() {
    const token = getAccessToken();

    if (!token || refreshing) return;

    setRefreshing(true);
    setProjectError("");

    try {
      const data = await getProjects(token);
      setProjects(data);
    } catch (error) {
      setProjectError(
        error instanceof Error
          ? error.message
          : "Unable to refresh projects",
      );
    } finally {
      setRefreshing(false);
    }
  }

  const statistics = useMemo(() => {
    const total = projects.length;

    const active = projects.filter((project) =>
      ["planning", "in_progress", "on_hold"].includes(project.status),
    ).length;

    const completed = projects.filter(
      (project) => project.status === "completed",
    ).length;

    const progress = total
      ? Math.round(
          projects.reduce(
            (sum, project) =>
              sum + getProgress(project.progress_percentage),
            0,
          ) / total,
        )
      : 0;

    const budget = projects.reduce(
      (sum, project) => sum + (Number(project.budget) || 0),
      0,
    );

    return { total, active, completed, progress, budget };
  }, [projects]);

  const recentProjects = useMemo(
    () =>
      [...projects]
        .sort((a, b) => {
          const first = new Date(a.created_at).getTime() || 0;
          const second = new Date(b.created_at).getTime() || 0;
          return second - first;
        })
        .slice(0, 5),
    [projects],
  );

  if (loading || !user) {
    return (
      <main className="db-loading">
        <div className="db-loading-mark">A</div>
        <div className="db-loading-bar">
          <span />
        </div>
        <p>Preparing your workspace</p>
      </main>
    );
  }

  return (
    <div className="db-app">
      <Sidebar role={user.role} />

      <div className="db-page-shell">
        <Topbar user={user} />

        <main className="db-main">
          <div className="db-content">
            <motion.section
              className="db-welcome"
              initial={reducedMotion ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 }}
            >
              <div>
                <span className="db-eyebrow">
                  WORKSPACE / {roleTitles[user.role].toUpperCase()}
                </span>

                <h1>
                  Welcome back,
                  <br />
                  <span>{user.full_name.split(" ")[0]}.</span>
                </h1>

                <p>
                  Your projects, progress and priorities in one
                  beautifully connected place.
                </p>
              </div>

              <div className="db-welcome-actions">
                <button
                  type="button"
                  className="db-refresh-button"
                  onClick={refreshProjects}
                  disabled={refreshing}
                >
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className={refreshing ? "db-spinning" : ""}
                  >
                    <path d="M20 7v5h-5M4 17v-5h5" />
                    <path d="M5.5 9A7 7 0 0 1 18 7l2 5M4 12l2 5a7 7 0 0 0 12.5-2" />
                  </svg>
                  {refreshing ? "Refreshing" : "Refresh"}
                </button>

                <Link href="/dashboard/projects" className="db-primary-button">
                  View projects
                  <DashboardIcon name="arrow" size={17} />
                </Link>
              </div>
            </motion.section>

            {projectError && (
              <div className="db-error" role="alert">
                <span>
                  Project data could not be loaded: {projectError}
                </span>
                <button
                  type="button"
                  onClick={refreshProjects}
                  disabled={refreshing}
                >
                  Retry
                </button>
              </div>
            )}

            <motion.section
              className="db-stat-grid"
              aria-label="Project statistics"
              initial={reducedMotion ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.1 }}
            >
              <article className="db-stat-card">
                <div className="db-stat-top">
                  <span>Total projects</span>
                  <span className="db-stat-icon">
                    <DashboardIcon name="projects" />
                  </span>
                </div>
                <strong>{statistics.total}</strong>
                <p>Projects visible to your account</p>
                <div className="db-stat-bottom">PORTFOLIO OVERVIEW</div>
              </article>

              <article className="db-stat-card">
                <div className="db-stat-top">
                  <span>Active projects</span>
                  <span className="db-stat-icon">
                    <DashboardIcon name="milestones" />
                  </span>
                </div>
                <strong>{statistics.active}</strong>
                <p>Planning, ongoing or on hold</p>
                <div className="db-stat-bottom">
                  {statistics.completed} COMPLETED
                </div>
              </article>

              <article className="db-stat-card">
                <div className="db-stat-top">
                  <span>Average progress</span>
                  <span className="db-stat-icon">
                    <DashboardIcon name="reports" />
                  </span>
                </div>
                <strong>{statistics.progress}<small>%</small></strong>
                <p>Across accessible projects</p>
                <div
                  className="db-stat-progress"
                  role="progressbar"
                  aria-label="Average project progress"
                  aria-valuenow={statistics.progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <motion.span
                    initial={reducedMotion ? false : { width: 0 }}
                    animate={{ width: `${statistics.progress}%` }}
                    transition={{ duration: 0.85, delay: 0.4 }}
                  />
                </div>
              </article>

              <article className="db-stat-card db-stat-card-dark">
                <div className="db-stat-top">
                  <span>Combined budget</span>
                  <span className="db-stat-icon">
                    <DashboardIcon name="payments" />
                  </span>
                </div>
                <strong className="db-budget-value">
                  {currency.format(statistics.budget)}
                </strong>
                <p>Budget across accessible projects</p>
                <div className="db-stat-bottom">FINANCIAL OVERVIEW</div>
              </article>
            </motion.section>

            <div className="db-content-grid">
              <motion.section
                className="db-panel db-project-panel"
                initial={reducedMotion ? false : { opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.6 }}
              >
                <div className="db-panel-heading">
                  <div>
                    <span className="db-panel-overline">
                      PROJECT PORTFOLIO
                    </span>
                    <h2>Recent projects</h2>
                    <p>Keep your next steps in sight.</p>
                  </div>
                  <Link href="/dashboard/projects" className="db-panel-link">
                    View all
                    <DashboardIcon name="arrow" size={16} />
                  </Link>
                </div>

                {recentProjects.length === 0 ? (
                  <div className="db-empty-projects">
                    <div className="db-empty-icon">
                      <DashboardIcon name="projects" size={26} />
                    </div>
                    <h3>No projects to display</h3>
                    <p>
                      Projects available to your account will appear here.
                    </p>
                    <Link href="/dashboard/projects">
                      Open projects
                      <DashboardIcon name="arrow" size={16} />
                    </Link>
                  </div>
                ) : (
                  <div className="db-project-list">
                    {recentProjects.map((project, index) => {
                      const progress = getProgress(
                        project.progress_percentage,
                      );

                      return (
                        <motion.div
                          key={project.id}
                          initial={
                            reducedMotion
                              ? false
                              : { opacity: 0, x: -12 }
                          }
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.07 + 0.2 }}
                        >
                          <Link
                            href={`/dashboard/projects/${project.id}`}
                            className="db-project-row"
                          >
                            <span className="db-project-row-number">
                              {String(index + 1).padStart(2, "0")}
                            </span>

                            <div className="db-project-row-info">
                              <strong>{project.name}</strong>
                              <span>
                                {project.location || "Location not set"}
                                {" · "}
                                {formatDate(project.created_at)}
                              </span>
                            </div>

                            <div className="db-project-row-progress">
                              <div>
                                <span>{formatStatus(project.status)}</span>
                                <strong>{progress}%</strong>
                              </div>
                              <div className="db-project-track">
                                <span style={{ width: `${progress}%` }} />
                              </div>
                            </div>

                            <span className="db-project-row-arrow">
                              <DashboardIcon name="arrow" size={17} />
                            </span>
                          </Link>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </motion.section>

              <motion.section
                className="db-panel db-account-panel"
                initial={reducedMotion ? false : { opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.6, delay: 0.1 }}
              >
                <div className="db-panel-heading">
                  <div>
                    <span className="db-panel-overline">
                      PERSONAL WORKSPACE
                    </span>
                    <h2>Account overview</h2>
                    <p>Your access and identity.</p>
                  </div>
                </div>

                <div className="db-account-identity">
                  <div className="db-account-avatar">
                    {user.full_name
                      .trim()
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((part) => part.charAt(0))
                      .join("")
                      .toUpperCase()}
                  </div>
                  <div>
                    <strong>{user.full_name}</strong>
                    <span>{roleTitles[user.role]}</span>
                  </div>
                </div>

                <div className="db-account-details">
                  <div>
                    <span>EMAIL ADDRESS</span>
                    <strong>{user.email}</strong>
                  </div>
                  <div>
                    <span>ACCOUNT ROLE</span>
                    <strong>{user.role.replace(/_/g, " ")}</strong>
                  </div>
                  <div>
                    <span>ACCOUNT STATUS</span>
                    <strong className="db-account-status">
                      <span className="db-system-dot" />
                      {user.is_active ? "Active" : "Inactive"}
                    </strong>
                  </div>
                  <div>
                    <span>VERIFICATION</span>
                    <strong>
                      {user.is_verified ? "Verified" : "Pending verification"}
                    </strong>
                  </div>
                </div>
              </motion.section>
            </div>

            <motion.section
              className="db-bottom-banner"
              initial={reducedMotion ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.55 }}
            >
              <div className="db-banner-pattern" aria-hidden="true" />
              <div>
                <span>ARCHIFY / CONNECTED CONSTRUCTION</span>
                <h2>
                  Better visibility.
                  <br />
                  <em>Better building.</em>
                </h2>
                <p>
                  From the first plan to the final update, stay connected
                  to what matters.
                </p>
              </div>
              <Link href="/dashboard/projects">
                Explore your projects
                <DashboardIcon name="arrow" size={17} />
              </Link>
            </motion.section>

            <footer className="db-page-footer">
              <span>ARCHIFY · CONSTRUCTION MANAGEMENT</span>
              <span>DESIGNED FOR CLARITY</span>
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
