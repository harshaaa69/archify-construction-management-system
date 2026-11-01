"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import Sidebar from "@/components/dashboard/sidebar";
import Topbar from "@/components/dashboard/topbar";
import ClientDashboard from "@/components/dashboard/client-dashboard";
import ArchitectDashboard from "@/components/dashboard/architect-dashboard";
import CivilEngineerDashboard from "@/components/dashboard/civil-engineer-dashboard";
import ContractorDashboard from "@/components/dashboard/contractor-dashboard";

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
import "./client-dashboard.css";
import "./architect-dashboard.css";
import "./civil-engineer-dashboard.css";
import "./contractor-dashboard.css";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

function displayStatus(status: string) {
  return status.replace(/_/g, " ");
}

export default function DashboardPage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState("");
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [projectError, setProjectError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      const accessToken = getAccessToken();

      if (!accessToken) {
        clearSession();
        router.replace("/login");
        return;
      }

      const stored = getStoredUser();

      if (
        stored &&
        !cancelled &&
        stored.role !== "worker" &&
        stored.role !== "admin"
      ) {
        setUser(stored);
      }

      let currentUser: User;

      try {
        currentUser = await getCurrentUser(accessToken);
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

      if (currentUser.role === "worker") {
        router.replace("/worker");
        return;
      }

      if (currentUser.role === "admin") {
        router.replace("/admin");
        return;
      }

      setUser(currentUser);
      setToken(accessToken);

      try {
        const data = await getProjects(accessToken);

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
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void initialize();

    return () => {
      cancelled = true;
    };
  }, [router]);

  const refreshProjects = useCallback(async () => {
    const accessToken = getAccessToken();

    if (!accessToken || refreshing) {
      return;
    }

    setRefreshing(true);
    setProjectError("");

    try {
      const data = await getProjects(accessToken);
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
  }, [refreshing]);

  const statistics = useMemo(() => {
    const total = projects.length;

    const active = projects.filter((project) =>
      ["planning", "in_progress", "on_hold"].includes(
        project.status,
      ),
    ).length;

    const completed = projects.filter(
      (project) => project.status === "completed",
    ).length;

    const progress = total
      ? Math.round(
          projects.reduce(
            (sum, project) =>
              sum +
              Math.min(
                100,
                Math.max(
                  0,
                  Number(project.progress_percentage) || 0,
                ),
              ),
            0,
          ) / total,
        )
      : 0;

    const budget = projects.reduce(
      (sum, project) =>
        sum + (Number(project.budget) || 0),
      0,
    );

    return {
      total,
      active,
      completed,
      progress,
      budget,
    };
  }, [projects]);

  const recent = useMemo(
    () =>
      [...projects]
        .sort(
          (a, b) =>
            (Date.parse(b.updated_at) || 0) -
            (Date.parse(a.updated_at) || 0),
        )
        .slice(0, 5),
    [projects],
  );

  if (loading || !user || !token) {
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
          {user.role === "client" ? (
            <ClientDashboard
              user={user}
              projects={projects}
              token={token}
              onRefresh={refreshProjects}
              refreshing={refreshing}
              projectError={projectError}
            />
          ) : user.role === "architect" ? (
            <ArchitectDashboard
              user={user}
              projects={projects}
              token={token}
              onRefresh={refreshProjects}
              refreshing={refreshing}
              projectError={projectError}
            />
          ) : user.role === "civil_engineer" ? (
            <CivilEngineerDashboard
              user={user}
              projects={projects}
              token={token}
              onRefresh={refreshProjects}
              refreshing={refreshing}
              projectError={projectError}
            />
          ) : user.role === "contractor" ? (
            <ContractorDashboard
              user={user}
              projects={projects}
              token={token}
              onRefresh={refreshProjects}
              refreshing={refreshing}
              projectError={projectError}
            />
          ) : (
            <div className="db-content">
              <section className="db-welcome">
                <div>
                  <span className="db-eyebrow">
                    ARCHIFY /{" "}
                    {displayStatus(user.role).toUpperCase()}
                  </span>

                  <h1>
                    Welcome back,
                    <br />
                    <span>
                      {user.full_name.trim().split(/\s+/)[0]}.
                    </span>
                  </h1>

                  <p>
                    Your projects, progress and priorities
                    in one connected workspace.
                  </p>
                </div>

                <div className="db-welcome-actions">
                  <button
                    type="button"
                    onClick={refreshProjects}
                    disabled={refreshing}
                    className="db-refresh-button"
                  >
                    {refreshing ? "Refreshing..." : "Refresh"}
                  </button>

                  <Link
                    href="/dashboard/projects"
                    className="db-primary-button"
                  >
                    View projects →
                  </Link>
                </div>
              </section>

              {projectError && (
                <div className="db-error" role="alert">
                  <span>
                    Projects could not be loaded:{" "}
                    {projectError}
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

              <section className="db-stat-grid">
                <article className="db-stat-card">
                  <div className="db-stat-top">
                    <span>Total projects</span>
                  </div>

                  <strong>{statistics.total}</strong>

                  <p>Projects visible to your account</p>

                  <div className="db-stat-bottom">
                    PORTFOLIO OVERVIEW
                  </div>
                </article>

                <article className="db-stat-card">
                  <div className="db-stat-top">
                    <span>Active projects</span>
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
                  </div>

                  <strong>
                    {statistics.progress}
                    <small>%</small>
                  </strong>

                  <p>Across your accessible projects</p>

                  <div className="db-stat-progress">
                    <span
                      style={{
                        width: `${statistics.progress}%`,
                      }}
                    />
                  </div>
                </article>

                <article className="db-stat-card db-stat-card-dark">
                  <div className="db-stat-top">
                    <span>Combined budget</span>
                  </div>

                  <strong className="db-budget-value">
                    {currency.format(statistics.budget)}
                  </strong>

                  <p>Across your accessible projects</p>

                  <div className="db-stat-bottom">
                    FINANCIAL OVERVIEW
                  </div>
                </article>
              </section>

              <div className="db-content-grid">
                <section className="db-panel db-project-panel">
                  <div className="db-panel-heading">
                    <div>
                      <span className="db-panel-overline">
                        PROJECT PORTFOLIO
                      </span>

                      <h2>Recent projects</h2>

                      <p>
                        Your most recently updated projects.
                      </p>
                    </div>

                    <Link
                      href="/dashboard/projects"
                      className="db-panel-link"
                    >
                      View all →
                    </Link>
                  </div>

                  {recent.length === 0 ? (
                    <div className="db-empty-projects">
                      <h3>No projects to display</h3>

                      <p>
                        Projects available to your account
                        will appear here.
                      </p>

                      <Link href="/dashboard/projects">
                        Open projects →
                      </Link>
                    </div>
                  ) : (
                    <div className="db-project-list">
                      {recent.map((project, index) => (
                        <Link
                          key={project.id}
                          href={`/dashboard/projects/${project.id}`}
                          className="db-project-row"
                        >
                          <span className="db-project-row-number">
                            {String(index + 1).padStart(2, "0")}
                          </span>

                          <div className="db-project-row-info">
                            <strong>{project.name}</strong>

                            <span>
                              {project.location ||
                                "Location not set"}
                            </span>
                          </div>

                          <div className="db-project-row-progress">
                            <div>
                              <span>
                                {displayStatus(project.status)}
                              </span>

                              <strong>
                                {project.progress_percentage}%
                              </strong>
                            </div>

                            <div className="db-project-track">
                              <span
                                style={{
                                  width: `${Math.min(
                                    100,
                                    Math.max(
                                      0,
                                      Number(
                                        project.progress_percentage,
                                      ) || 0,
                                    ),
                                  )}%`,
                                }}
                              />
                            </div>
                          </div>

                          <span className="db-project-row-arrow">
                            →
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}
                </section>

                <section className="db-panel db-account-panel">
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

                      <span>
                        {displayStatus(user.role)}
                      </span>
                    </div>
                  </div>

                  <div className="db-account-details">
                    <div>
                      <span>EMAIL ADDRESS</span>

                      <strong>{user.email}</strong>
                    </div>

                    <div>
                      <span>ACCOUNT ROLE</span>

                      <strong>
                        {displayStatus(user.role)}
                      </strong>
                    </div>

                    <div>
                      <span>ACCOUNT STATUS</span>

                      <strong className="db-account-status">
                        <span className="db-system-dot" />

                        {user.is_active
                          ? "Active"
                          : "Inactive"}
                      </strong>
                    </div>

                    <div>
                      <span>VERIFICATION</span>

                      <strong>
                        {user.is_verified
                          ? "Verified"
                          : "Pending verification"}
                      </strong>
                    </div>
                  </div>
                </section>
              </div>

              <section className="db-bottom-banner">
                <div
                  className="db-banner-pattern"
                  aria-hidden="true"
                />

                <div>
                  <span>
                    ARCHIFY / CONNECTED CONSTRUCTION
                  </span>

                  <h2>
                    Better visibility.
                    <br />
                    <em>Better building.</em>
                  </h2>

                  <p>
                    Keep your work and progress connected.
                  </p>
                </div>

                <Link href="/dashboard/projects">
                  Explore your projects →
                </Link>
              </section>

              <footer className="db-page-footer">
                <span>
                  ARCHIFY · CONSTRUCTION MANAGEMENT
                </span>

                <span>DESIGNED FOR CLARITY</span>
              </footer>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}