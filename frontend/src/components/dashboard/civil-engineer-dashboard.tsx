"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  FileText,
  FolderKanban,
  HardHat,
  MapPin,
  RefreshCw,
  TrendingUp,
} from "lucide-react";

import { getBuildingPlans } from "@/lib/api";
import type { User } from "@/types/auth";
import type { Project } from "@/types/project";

type CivilEngineerDashboardProps = {
  user: User;
  projects: Project[];
  token: string;
  onRefresh: () => Promise<void>;
  refreshing: boolean;
  projectError: string;
};

type PlanSummary = {
  count: number;
  failed: number;
  loading: boolean;
};

const initialPlanSummary: PlanSummary = {
  count: 0,
  failed: 0,
  loading: true,
};

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

function formatDate(value: string | null) {
  if (!value) return "Not scheduled";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Not scheduled"
    : dateFormatter.format(date);
}

function formatStatus(status: string) {
  return status.replace(/_/g, " ");
}

function safeProgress(value: number) {
  return Math.min(100, Math.max(0, Number(value) || 0));
}

function getFirstName(name: string) {
  return name.trim().split(/\s+/)[0] || "Engineer";
}

export default function CivilEngineerDashboard({
  user,
  projects,
  token,
  onRefresh,
  refreshing,
  projectError,
}: CivilEngineerDashboardProps) {
  const reducedMotion = useReducedMotion();

  const [plans, setPlans] =
    useState<PlanSummary>(initialPlanSummary);

  const [reloadKey, setReloadKey] = useState(0);

  const assignedProjects = useMemo(
    () =>
      projects.filter(
        (project) => project.civil_engineer_id === user.id,
      ),
    [projects, user.id],
  );

  useEffect(() => {
    let cancelled = false;

    async function loadPlans() {
      if (assignedProjects.length === 0) {
        if (!cancelled) {
          setPlans({
            count: 0,
            failed: 0,
            loading: false,
          });
        }

        return;
      }

      const results = await Promise.allSettled(
        assignedProjects.map((project) =>
          getBuildingPlans(token, project.id),
        ),
      );

      if (cancelled) return;

      let count = 0;
      let failed = 0;

      for (const result of results) {
        if (result.status === "fulfilled") {
          count += result.value.length;
        } else {
          failed += 1;
        }
      }

      setPlans({
        count,
        failed,
        loading: false,
      });
    }

    loadPlans();

    return () => {
      cancelled = true;
    };
  }, [assignedProjects, token, reloadKey]);

  const statistics = useMemo(() => {
    const total = assignedProjects.length;

    const active = assignedProjects.filter((project) =>
      ["planning", "in_progress", "on_hold"].includes(
        project.status,
      ),
    ).length;

    const inProgress = assignedProjects.filter(
      (project) => project.status === "in_progress",
    ).length;

    const completed = assignedProjects.filter(
      (project) => project.status === "completed",
    ).length;

    const averageProgress = total
      ? Math.round(
          assignedProjects.reduce(
            (sum, project) =>
              sum + safeProgress(project.progress_percentage),
            0,
          ) / total,
        )
      : 0;

    return {
      total,
      active,
      inProgress,
      completed,
      averageProgress,
    };
  }, [assignedProjects]);

  const recentProjects = useMemo(
    () =>
      [...assignedProjects]
        .sort(
          (a, b) =>
            (Date.parse(b.updated_at) || 0) -
            (Date.parse(a.updated_at) || 0),
        )
        .slice(0, 5),
    [assignedProjects],
  );

  const upcomingDeadlines = useMemo(
    () =>
      assignedProjects
        .filter(
          (project) =>
            project.expected_end_date !== null &&
            !["completed", "cancelled"].includes(
              project.status,
            ) &&
            !Number.isNaN(
              Date.parse(project.expected_end_date),
            ),
        )
        .sort(
          (a, b) =>
            Date.parse(a.expected_end_date!) -
            Date.parse(b.expected_end_date!),
        )
        .slice(0, 4),
    [assignedProjects],
  );

  async function refreshDashboard() {
    await onRefresh();
    setReloadKey((value) => value + 1);
  }

  const animation = reducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 18 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.5 },
      };

  return (
    <div className="ce-dashboard">
      <motion.section
        className="ce-intro"
        {...animation}
      >
        <div>
          <span className="ce-eyebrow">
            ARCHIFY / CIVIL ENGINEER WORKSPACE
          </span>

          <h1>
            Good to see you,
            <br />
            <em>{getFirstName(user.full_name)}.</em>
          </h1>

          <p>
            Stay informed about your assigned construction
            projects, site progress, plans and upcoming
            deadlines.
          </p>
        </div>

        <div className="ce-intro-actions">
          <button
            type="button"
            className="ce-button-secondary"
            onClick={refreshDashboard}
            disabled={refreshing}
          >
            <RefreshCw
              size={16}
              className={refreshing ? "ce-spinning" : ""}
            />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>

          <Link
            href="/dashboard/projects"
            className="ce-button-primary"
          >
            View projects
            <ArrowRight size={16} />
          </Link>
        </div>
      </motion.section>

      {projectError && (
        <div className="ce-error" role="alert">
          <span>
            Unable to load projects: {projectError}
          </span>

          <button
            type="button"
            onClick={refreshDashboard}
            disabled={refreshing}
          >
            Retry
          </button>
        </div>
      )}

      <motion.section
        className="ce-hero"
        {...animation}
      >
        <div className="ce-hero-content">
          <span className="ce-hero-label">
            THE SITE OVERVIEW
          </span>

          <h2>
            Every detail.
            <br />
            <em>Every stage.</em>
          </h2>

          <p>
            From the first site activity to the final
            milestone, keep your project progress in view.
          </p>

          <Link href="/dashboard/projects">
            Explore your projects
            <ArrowRight size={17} />
          </Link>
        </div>

        <div
          className="ce-hero-lines"
          aria-hidden="true"
        />

        <HardHat
          className="ce-hero-icon"
          size={205}
          strokeWidth={0.65}
          aria-hidden="true"
        />

        <span className="ce-hero-caption">
          ARCHIFY / ENGINEERING
        </span>
      </motion.section>

      <section className="ce-overview-section">
        <div className="ce-section-heading">
          <div>
            <span className="ce-eyebrow">
              YOUR PROJECT ACTIVITY
            </span>
            <h2>Engineering overview</h2>
          </div>

          <span className="ce-section-note">
            ASSIGNED PROJECTS
          </span>
        </div>

        <div className="ce-stat-grid">
          <article className="ce-stat-card">
            <div className="ce-stat-heading">
              <span>Assigned projects</span>
              <FolderKanban size={19} />
            </div>

            <strong>{statistics.total}</strong>

            <p>Projects assigned to your account</p>

            <div className="ce-stat-footer">
              {statistics.active} ACTIVE PROJECTS
            </div>
          </article>

          <article className="ce-stat-card">
            <div className="ce-stat-heading">
              <span>In progress</span>
              <HardHat size={19} />
            </div>

            <strong>{statistics.inProgress}</strong>

            <p>Projects currently under construction</p>

            <div className="ce-stat-footer">
              SITE EXECUTION
            </div>
          </article>

          <article className="ce-stat-card">
            <div className="ce-stat-heading">
              <span>Completed projects</span>
              <CheckCircle2 size={19} />
            </div>

            <strong>{statistics.completed}</strong>

            <p>Assigned projects marked complete</p>

            <div className="ce-stat-footer">
              COMPLETED WORK
            </div>
          </article>

          <article className="ce-stat-card ce-stat-card-dark">
            <div className="ce-stat-heading">
              <span>Average progress</span>
              <TrendingUp size={19} />
            </div>

            <strong>
              {statistics.averageProgress}
              <small>%</small>
            </strong>

            <p>Across your assigned projects</p>

            <div className="ce-stat-progress">
              <span
                style={{
                  width: `${statistics.averageProgress}%`,
                }}
              />
            </div>
          </article>
        </div>
      </section>

      <div className="ce-main-grid">
        <section className="ce-panel ce-project-panel">
          <div className="ce-panel-heading">
            <div>
              <span className="ce-eyebrow">
                PROJECT PORTFOLIO
              </span>

              <h2>Site progress</h2>

              <p>
                Latest updates from projects assigned to you.
              </p>
            </div>

            <Link href="/dashboard/projects">
              View all
              <ArrowRight size={16} />
            </Link>
          </div>

          {recentProjects.length === 0 ? (
            <div className="ce-empty">
              <HardHat size={32} strokeWidth={1.2} />

              <h3>No assigned projects yet</h3>

              <p>
                Projects will appear here when you
                are assigned as the civil engineer.
              </p>
            </div>
          ) : (
            <div className="ce-project-list">
              {recentProjects.map((project, index) => (
                <Link
                  key={project.id}
                  href={`/dashboard/projects/${project.id}`}
                  className="ce-project-row"
                >
                  <span className="ce-project-index">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <div className="ce-project-info">
                    <strong>{project.name}</strong>

                    <span className="ce-project-location">
                      <MapPin size={13} />
                      {project.location ||
                        "Location not provided"}
                    </span>

                    <div className="ce-progress-track">
                      <span
                        style={{
                          width: `${safeProgress(
                            project.progress_percentage,
                          )}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="ce-project-meta">
                    <strong>
                      {safeProgress(
                        project.progress_percentage,
                      )}
                      %
                    </strong>

                    <span>
                      {formatStatus(project.status)}
                    </span>
                  </div>

                  <ArrowRight
                    size={16}
                    className="ce-project-arrow"
                  />
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="ce-panel ce-plans-panel">
          <div className="ce-panel-heading">
            <div>
              <span className="ce-eyebrow">
                PROJECT DOCUMENTATION
              </span>

              <h2>Building plans</h2>

              <p>
                Plans available across your assigned projects.
              </p>
            </div>

            <FileText size={21} />
          </div>

          <div className="ce-plans-summary">
            <div className="ce-plans-icon">
              <ClipboardList size={29} />
            </div>

            <span>Available building plans</span>

            <strong>
              {plans.loading ? "..." : plans.count}
            </strong>

            <p>
              Plan records retrieved for your assigned projects
            </p>
          </div>

          {plans.failed > 0 && (
            <p className="ce-plan-warning">
              Unable to retrieve plans for {plans.failed}{" "}
              project(s). This count may be incomplete.
            </p>
          )}

          <Link
            href="/dashboard/plans"
            className="ce-panel-action"
          >
            Browse building plans
            <ArrowRight size={17} />
          </Link>
        </section>
      </div>

      <section className="ce-panel ce-deadline-panel">
        <div className="ce-panel-heading">
          <div>
            <span className="ce-eyebrow">
              UPCOMING MILESTONES
            </span>

            <h2>Project deadlines</h2>

            <p>
              Expected completion dates recorded for
              assigned projects.
            </p>
          </div>

          <CalendarDays size={22} />
        </div>

        {upcomingDeadlines.length === 0 ? (
          <div className="ce-empty ce-deadline-empty">
            <CalendarDays
              size={30}
              strokeWidth={1.2}
            />

            <h3>No upcoming project deadlines</h3>

            <p>
              Expected completion dates will appear
              here when available.
            </p>
          </div>
        ) : (
          <div className="ce-deadline-list">
            {upcomingDeadlines.map((project) => (
              <Link
                key={project.id}
                href={`/dashboard/projects/${project.id}`}
                className="ce-deadline-row"
              >
                <div>
                  <strong>{project.name}</strong>

                  <span>
                    {formatStatus(project.status)}
                  </span>
                </div>

                <div className="ce-deadline-date">
                  <CalendarDays size={16} />

                  <time
                    dateTime={
                      project.expected_end_date ??
                      undefined
                    }
                  >
                    {formatDate(
                      project.expected_end_date,
                    )}
                  </time>
                </div>

                <ArrowRight size={16} />
              </Link>
            ))}
          </div>
        )}
      </section>

      <footer className="ce-footer">
        <span>ARCHIFY / CIVIL ENGINEERING</span>
        <span>BUILT FOR BETTER SITE VISIBILITY</span>
      </footer>
    </div>
  );
}