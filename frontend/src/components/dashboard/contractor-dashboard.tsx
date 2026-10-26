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
  IndianRupee,
  MapPin,
  RefreshCw,
  TrendingUp,
} from "lucide-react";

import { getBuildingPlans } from "@/lib/api";
import type { User } from "@/types/auth";
import type { Project } from "@/types/project";

type ContractorDashboardProps = {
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

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

function formatCurrency(value: number) {
  return currencyFormatter.format(value);
}

function formatDate(value: string | null) {
  if (!value) return "Not scheduled";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Not scheduled"
    : dateFormatter.format(date);
}

function formatStatus(value: string) {
  return value.replace(/_/g, " ");
}

function safeProgress(value: number) {
  return Math.max(0, Math.min(100, Number(value) || 0));
}

function firstName(value: string) {
  return value.trim().split(/\s+/)[0] || "Contractor";
}

function numericValue(value: string) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

export default function ContractorDashboard({
  user,
  projects,
  token,
  onRefresh,
  refreshing,
  projectError,
}: ContractorDashboardProps) {
  const reducedMotion = useReducedMotion();

  const [planSummary, setPlanSummary] =
    useState<PlanSummary>(initialPlanSummary);

  const [reloadKey, setReloadKey] = useState(0);

  const assignedProjects = useMemo(
    () =>
      projects.filter(
        (project) => project.contractor_id === user.id,
      ),
    [projects, user.id],
  );

  useEffect(() => {
    let cancelled = false;

    async function loadPlans() {
      if (assignedProjects.length === 0) {
        if (!cancelled) {
          setPlanSummary({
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

      setPlanSummary({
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

    const totalBudget = assignedProjects.reduce(
      (sum, project) => sum + numericValue(project.budget),
      0,
    );

    const recordedCost = assignedProjects.reduce(
      (sum, project) => sum + numericValue(project.actual_cost),
      0,
    );

    return {
      total,
      active,
      inProgress,
      completed,
      averageProgress,
      totalBudget,
      recordedCost,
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

  const entrance = reducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 18 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.5 },
      };

  return (
    <div className="ct-dashboard">
      <motion.section className="ct-intro" {...entrance}>
        <div>
          <span className="ct-eyebrow">
            ARCHIFY / CONTRACTOR WORKSPACE
          </span>

          <h1>
            Welcome back,
            <br />
            <em>{firstName(user.full_name)}.</em>
          </h1>

          <p>
            Keep track of your assigned construction projects,
            on-site progress, building plans and recorded costs
            from one workspace.
          </p>
        </div>

        <div className="ct-intro-actions">
          <button
            type="button"
            className="ct-button-secondary"
            onClick={refreshDashboard}
            disabled={refreshing}
          >
            <RefreshCw
              size={16}
              className={refreshing ? "ct-spinning" : ""}
            />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>

          <Link
            href="/dashboard/projects"
            className="ct-button-primary"
          >
            View projects
            <ArrowRight size={16} />
          </Link>
        </div>
      </motion.section>

      {projectError && (
        <div className="ct-error" role="alert">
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

      <motion.section className="ct-hero" {...entrance}>
        <div className="ct-hero-content">
          <span className="ct-hero-label">
            THE CONSTRUCTION WORKSPACE
          </span>

          <h2>
            Keep work moving.
            <br />
            <em>Stay in control.</em>
          </h2>

          <p>
            Follow the details that matter during project
            execution, from construction progress to
            documentation and project costs.
          </p>

          <Link href="/dashboard/projects">
            Explore assigned projects
            <ArrowRight size={17} />
          </Link>
        </div>

        <div className="ct-hero-grid" aria-hidden="true" />

        <HardHat
          className="ct-hero-icon"
          size={205}
          strokeWidth={0.65}
          aria-hidden="true"
        />

        <span className="ct-hero-caption">
          ARCHIFY / CONTRACTOR DESK
        </span>
      </motion.section>

      <section className="ct-overview-section">
        <div className="ct-section-heading">
          <div>
            <span className="ct-eyebrow">
              YOUR CONSTRUCTION ACTIVITY
            </span>
            <h2>Contractor overview</h2>
          </div>

          <span className="ct-section-note">
            ASSIGNED PROJECT DATA
          </span>
        </div>

        <div className="ct-stat-grid">
          <article className="ct-stat-card">
            <div className="ct-stat-heading">
              <span>Assigned projects</span>
              <FolderKanban size={19} />
            </div>

            <strong>{statistics.total}</strong>

            <p>Projects assigned to your account</p>

            <div className="ct-stat-footer">
              {statistics.active} ACTIVE PROJECTS
            </div>
          </article>

          <article className="ct-stat-card">
            <div className="ct-stat-heading">
              <span>Under construction</span>
              <HardHat size={19} />
            </div>

            <strong>{statistics.inProgress}</strong>

            <p>Projects currently in progress</p>

            <div className="ct-stat-footer">
              CONSTRUCTION ACTIVITY
            </div>
          </article>

          <article className="ct-stat-card">
            <div className="ct-stat-heading">
              <span>Completed projects</span>
              <CheckCircle2 size={19} />
            </div>

            <strong>{statistics.completed}</strong>

            <p>Assigned projects marked complete</p>

            <div className="ct-stat-footer">
              PROJECT COMPLETION
            </div>
          </article>

          <article className="ct-stat-card ct-stat-card-dark">
            <div className="ct-stat-heading">
              <span>Average progress</span>
              <TrendingUp size={19} />
            </div>

            <strong>
              {statistics.averageProgress}
              <small>%</small>
            </strong>

            <p>Across your assigned projects</p>

            <div className="ct-stat-progress">
              <span
                style={{
                  width: `${statistics.averageProgress}%`,
                }}
              />
            </div>
          </article>
        </div>
      </section>

      <div className="ct-main-grid">
        <section className="ct-panel ct-project-panel">
          <div className="ct-panel-heading">
            <div>
              <span className="ct-eyebrow">
                CONSTRUCTION PORTFOLIO
              </span>

              <h2>Project execution</h2>

              <p>
                Recent updates from your assigned projects.
              </p>
            </div>

            <Link href="/dashboard/projects">
              View all
              <ArrowRight size={16} />
            </Link>
          </div>

          {recentProjects.length === 0 ? (
            <div className="ct-empty">
              <HardHat size={32} strokeWidth={1.2} />

              <h3>No assigned projects yet</h3>

              <p>
                Projects will appear here when you are
                assigned as their contractor.
              </p>
            </div>
          ) : (
            <div className="ct-project-list">
              {recentProjects.map((project, index) => (
                <Link
                  key={project.id}
                  href={`/dashboard/projects/${project.id}`}
                  className="ct-project-row"
                >
                  <span className="ct-project-index">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <div className="ct-project-info">
                    <strong>{project.name}</strong>

                    <span className="ct-project-location">
                      <MapPin size={13} />
                      {project.location ||
                        "Location not provided"}
                    </span>

                    <div className="ct-progress-track">
                      <span
                        style={{
                          width: `${safeProgress(
                            project.progress_percentage,
                          )}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="ct-project-meta">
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
                    className="ct-project-arrow"
                  />
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="ct-panel ct-plans-panel">
          <div className="ct-panel-heading">
            <div>
              <span className="ct-eyebrow">
                PROJECT DOCUMENTATION
              </span>

              <h2>Building plans</h2>

              <p>
                Plans associated with your assigned projects.
              </p>
            </div>

            <FileText size={21} />
          </div>

          <div className="ct-plans-summary">
            <div className="ct-plans-icon">
              <ClipboardList size={28} />
            </div>

            <span>Available building plans</span>

            <strong>
              {planSummary.loading
                ? "..."
                : planSummary.count}
            </strong>

            <p>
              Plan records retrieved from the existing
              project API.
            </p>
          </div>

          {planSummary.failed > 0 && (
            <p className="ct-plan-warning">
              Plans could not be retrieved for{" "}
              {planSummary.failed} project(s).
              The displayed count may be incomplete.
            </p>
          )}

          <Link
            href="/dashboard/plans"
            className="ct-panel-action"
          >
            Browse building plans
            <ArrowRight size={17} />
          </Link>
        </section>
      </div>

      <section className="ct-finance-section">
        <div className="ct-section-heading">
          <div>
            <span className="ct-eyebrow">
              PROJECT FINANCIAL RECORDS
            </span>

            <h2>Budget & recorded costs</h2>
          </div>

          <span className="ct-section-note">
            ALL ASSIGNED PROJECTS
          </span>
        </div>

        <div className="ct-finance-grid">
          <article className="ct-finance-card">
            <div className="ct-finance-label">
              <span>Combined project budgets</span>
              <IndianRupee size={19} />
            </div>

            <strong>
              {formatCurrency(statistics.totalBudget)}
            </strong>

            <p>
              Sum of project budgets recorded in ARCHIFY.
            </p>
          </article>

          <article className="ct-finance-card">
            <div className="ct-finance-label">
              <span>Combined recorded costs</span>
              <TrendingUp size={19} />
            </div>

            <strong>
              {formatCurrency(statistics.recordedCost)}
            </strong>

            <p>
              Sum of actual costs currently recorded
              against assigned projects.
            </p>
          </article>
        </div>

        <p className="ct-finance-note">
          These totals come from project records. They are
          not payment balances or contractor earnings.
        </p>
      </section>

      <section className="ct-panel ct-deadline-panel">
        <div className="ct-panel-heading">
          <div>
            <span className="ct-eyebrow">
              PROJECT SCHEDULE
            </span>

            <h2>Expected completion dates</h2>

            <p>
              Recorded deadlines for assigned projects
              that are not marked complete or cancelled.
            </p>
          </div>

          <CalendarDays size={22} />
        </div>

        {upcomingDeadlines.length === 0 ? (
          <div className="ct-empty ct-deadline-empty">
            <CalendarDays
              size={30}
              strokeWidth={1.2}
            />

            <h3>No project deadlines available</h3>

            <p>
              Expected completion dates will appear
              here when they are recorded.
            </p>
          </div>
        ) : (
          <div className="ct-deadline-list">
            {upcomingDeadlines.map((project) => (
              <Link
                key={project.id}
                href={`/dashboard/projects/${project.id}`}
                className="ct-deadline-row"
              >
                <div>
                  <strong>{project.name}</strong>

                  <span>
                    {formatStatus(project.status)}
                  </span>
                </div>

                <div className="ct-deadline-date">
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

      <footer className="ct-footer">
        <span>ARCHIFY / CONTRACTOR WORKSPACE</span>
        <span>PROJECTS. PROGRESS. CONTROL.</span>
      </footer>
    </div>
  );
}