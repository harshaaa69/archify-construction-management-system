
"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";

import { getBuildingPlans } from "@/lib/api";
import type { BuildingPlan } from "@/types/building-plan";
import type { Project } from "@/types/project";
import type { User } from "@/types/auth";

type Props = {
  user: User;
  projects: Project[];
  token: string;
  onRefresh: () => Promise<void>;
  refreshing: boolean;
  projectError: string;
};

type PlanSummary = {
  total: number;
  approved: number;
  pending: number;
  other: number;
  failedProjects: number;
};

const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const number = new Intl.NumberFormat("en-IN");

function percent(value: number) {
  return Math.max(0, Math.min(100, Number(value) || 0));
}

function dateLabel(value: string | null) {
  if (!value) return "Not scheduled";

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) return "Not scheduled";

  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function statusLabel(value: string) {
  return value.replace(/_/g, " ");
}

function shortName(value: string) {
  return value.trim().split(/\s+/)[0] || "there";
}

function Icon({
  name,
  size = 20,
}: {
  name: "arrow" | "refresh" | "calendar" | "plans" | "budget";
  size?: number;
}) {
  const paths = {
    arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
    refresh: (
      <>
        <path d="M20 7v5h-5M4 17v-5h5" />
        <path d="M5.5 9A7 7 0 0 1 18 7l2 5M4 12l2 5a7 7 0 0 0 12.5-2" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M7 3v4m10-4v4M3 10h18" />
      </>
    ),
    plans: (
      <>
        <path d="M5 3h10l4 4v14H5zM15 3v5h4M8 13h8M8 17h6" />
      </>
    ),
    budget: (
      <>
        <rect x="2" y="5" width="20" height="14" rx="3" />
        <path d="M2 10h20M6 15h5" />
      </>
    ),
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

export default function ClientDashboard({
  user,
  projects,
  token,
  onRefresh,
  refreshing,
  projectError,
}: Props) {
  const reducedMotion = useReducedMotion();

  const [plans, setPlans] = useState<PlanSummary>({
    total: 0,
    approved: 0,
    pending: 0,
    other: 0,
    failedProjects: 0,
  });

  const [plansLoading, setPlansLoading] = useState(true);
  const [plansReload, setPlansReload] = useState(0);

  const clientProjects = useMemo(
    () => projects.filter((project) => project.client_id === user.id),
    [projects, user.id],
  );

  useEffect(() => {
    let cancelled = false;

    async function loadPlans() {
      setPlansLoading(true);

      if (clientProjects.length === 0) {
        if (!cancelled) {
          setPlans({
            total: 0,
            approved: 0,
            pending: 0,
            other: 0,
            failedProjects: 0,
          });
          setPlansLoading(false);
        }
        return;
      }

      const results = await Promise.allSettled(
        clientProjects.map((project) =>
          getBuildingPlans(token, project.id),
        ),
      );

      if (cancelled) return;

      const allPlans: BuildingPlan[] = [];
      let failedProjects = 0;

      for (const result of results) {
        if (result.status === "fulfilled") {
          allPlans.push(...result.value);
        } else {
          failedProjects += 1;
        }
      }

      const approved = allPlans.filter(
        (plan) => String(plan.status).toLowerCase() === "approved",
      ).length;

      const pending = allPlans.filter((plan) =>
        ["pending", "submitted", "under_review", "in_review"].includes(
          String(plan.status).toLowerCase(),
        ),
      ).length;

      setPlans({
        total: allPlans.length,
        approved,
        pending,
        other: allPlans.length - approved - pending,
        failedProjects,
      });
      setPlansLoading(false);
    }

    loadPlans();

    return () => {
      cancelled = true;
    };
  }, [clientProjects, token, plansReload]);

  const summary = useMemo(() => {
    const total = clientProjects.length;

    const ongoing = clientProjects.filter((project) =>
      ["planning", "in_progress", "on_hold"].includes(project.status),
    ).length;

    const completed = clientProjects.filter(
      (project) => project.status === "completed",
    ).length;

    const averageProgress = total
      ? Math.round(
          clientProjects.reduce(
            (sum, project) => sum + percent(project.progress_percentage),
            0,
          ) / total,
        )
      : 0;

    const budget = clientProjects.reduce(
      (sum, project) => sum + (Number(project.budget) || 0),
      0,
    );

    const actualCost = clientProjects.reduce(
      (sum, project) => sum + (Number(project.actual_cost) || 0),
      0,
    );

    return {
      total,
      ongoing,
      completed,
      averageProgress,
      budget,
      actualCost,
    };
  }, [clientProjects]);

  const recent = useMemo(
    () =>
      [...clientProjects]
        .sort(
          (a, b) =>
            (Date.parse(b.updated_at) || 0) -
            (Date.parse(a.updated_at) || 0),
        )
        .slice(0, 4),
    [clientProjects],
  );

  const upcoming = useMemo(
    () =>
      clientProjects
        .filter(
          (project) =>
            project.expected_end_date &&
            !["completed", "cancelled"].includes(project.status) &&
            !Number.isNaN(Date.parse(project.expected_end_date)),
        )
        .sort(
          (a, b) =>
            Date.parse(a.expected_end_date!) -
            Date.parse(b.expected_end_date!),
        )
        .slice(0, 3),
    [clientProjects],
  );

  const motionProps = reducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 20 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.55 },
      };

  async function refreshEverything() {
    await onRefresh();
    setPlansReload((value) => value + 1);
  }

  return (
    <div className="cd-wrap">
      <motion.section className="cd-intro" {...motionProps}>
        <div>
          <p className="cd-kicker">YOUR SPACE / CLIENT OVERVIEW</p>
          <h1>
            Good to see you,
            <br />
            <em>{shortName(user.full_name)}.</em>
          </h1>
          <p className="cd-intro-description">
            Every decision, every detail and every step of your building
            journey in one place.
          </p>
        </div>

        <div className="cd-intro-actions">
          <button
            type="button"
            className="cd-button-outline"
            disabled={refreshing}
            onClick={refreshEverything}
          >
            <Icon name="refresh" size={17} />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
          <Link href="/dashboard/projects" className="cd-button-primary">
            My projects <Icon name="arrow" size={17} />
          </Link>
        </div>
      </motion.section>

      {projectError && (
        <div className="cd-error" role="alert">
          <span>Projects could not be loaded: {projectError}</span>
          <button
            type="button"
            disabled={refreshing}
            onClick={refreshEverything}
          >
            Retry
          </button>
        </div>
      )}

      <motion.section
        className="cd-hero"
        initial={reducedMotion ? false : { opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, delay: 0.1 }}
      >
        <div className="cd-hero-copy">
          <p className="cd-hero-label">A CLEARER VIEW OF WHAT MATTERS</p>
          <h2>
            Your vision.
            <br />
            <em>Taking shape.</em>
          </h2>
          <p>
            Track the progress of your projects, review your plans and
            stay connected to the work behind every space.
          </p>
          <Link href="/dashboard/projects">
            Explore your portfolio <Icon name="arrow" size={17} />
          </Link>
        </div>
        <div className="cd-hero-image" aria-hidden="true" />
        <div className="cd-hero-image-shade" aria-hidden="true" />
        <span className="cd-hero-index">ARCHIFY / 01</span>
      </motion.section>

      <div className="cd-section-heading">
        <div>
          <p className="cd-kicker">AT A GLANCE</p>
          <h2>Your building portfolio</h2>
        </div>
        <span>LIVE PROJECT DATA</span>
      </div>

      <section className="cd-metrics">
        <article className="cd-metric">
          <div className="cd-metric-label">
            <span>My projects</span>
            <span>01</span>
          </div>
          <strong>{number.format(summary.total)}</strong>
          <p>{summary.ongoing} active or in planning</p>
        </article>

        <article className="cd-metric">
          <div className="cd-metric-label">
            <span>Average completion</span>
            <span>02</span>
          </div>
          <strong>{summary.averageProgress}<small>%</small></strong>
          <div className="cd-meter">
            <motion.span
              initial={reducedMotion ? false : { width: 0 }}
              animate={{ width: `${summary.averageProgress}%` }}
              transition={{ duration: 0.85, delay: 0.25 }}
            />
          </div>
        </article>

        <article className="cd-metric">
          <div className="cd-metric-label">
            <span>Completed projects</span>
            <span>03</span>
          </div>
          <strong>{number.format(summary.completed)}</strong>
          <p>Projects marked completed</p>
        </article>

        <article className="cd-metric cd-metric-dark">
          <div className="cd-metric-label">
            <span>Total planned budget</span>
            <Icon name="budget" size={18} />
          </div>
          <strong className="cd-metric-money">
            {money.format(summary.budget)}
          </strong>
          <p>Across your projects</p>
        </article>
      </section>

      <div className="cd-two-column">
        <section className="cd-panel">
          <div className="cd-panel-heading">
            <div>
              <p className="cd-kicker">PORTFOLIO</p>
              <h2>Your projects</h2>
              <p>Recent updates from your construction journey.</p>
            </div>
            <Link href="/dashboard/projects">
              View all <Icon name="arrow" size={16} />
            </Link>
          </div>

          {recent.length === 0 ? (
            <div className="cd-empty">
              <span className="cd-empty-symbol">01 / START HERE</span>
              <h3>Your next chapter starts here.</h3>
              <p>
                Your construction projects will appear here as soon as
                they are available.
              </p>
              <Link href="/dashboard/projects">Explore projects →</Link>
            </div>
          ) : (
            <div className="cd-project-list">
              {recent.map((project, index) => (
                <Link
                  href={`/dashboard/projects/${project.id}`}
                  key={project.id}
                  className="cd-project-item"
                >
                  <div className="cd-project-index">
                    {String(index + 1).padStart(2, "0")}
                  </div>
                  <div className="cd-project-details">
                    <strong>{project.name}</strong>
                    <span>
                      {project.location || "Location not specified"}
                      {" · "}
                      {statusLabel(project.status)}
                    </span>
                    <div className="cd-project-track">
                      <span
                        style={{
                          width: `${percent(project.progress_percentage)}%`,
                        }}
                      />
                    </div>
                  </div>
                  <div className="cd-project-percentage">
                    {percent(project.progress_percentage)}%
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="cd-panel">
          <div className="cd-panel-heading">
            <div>
              <p className="cd-kicker">DOCUMENTS</p>
              <h2>Building plans</h2>
              <p>Your project plan review overview.</p>
            </div>
            <Link href="/dashboard/plans">
              Open <Icon name="arrow" size={16} />
            </Link>
          </div>

          <div className="cd-plans-summary">
            <div className="cd-plans-main">
              <div className="cd-plans-icon">
                <Icon name="plans" size={25} />
              </div>
              <span>Plans retrieved</span>
              <strong>{plansLoading ? "..." : plans.total}</strong>
            </div>

            <div className="cd-plans-breakdown">
              <div>
                <span className="cd-plan-status-dot cd-dot-approved" />
                <span>Approved</span>
                <strong>{plansLoading ? "..." : plans.approved}</strong>
              </div>
              <div>
                <span className="cd-plan-status-dot cd-dot-pending" />
                <span>Pending review</span>
                <strong>{plansLoading ? "..." : plans.pending}</strong>
              </div>
              <div>
                <span className="cd-plan-status-dot cd-dot-other" />
                <span>Other statuses</span>
                <strong>{plansLoading ? "..." : plans.other}</strong>
              </div>
            </div>

            {!plansLoading && plans.failedProjects > 0 && (
              <p className="cd-plan-warning">
                Plans for {plans.failedProjects} project(s) could not be
                retrieved. Counts may be incomplete.
              </p>
            )}

            <Link href="/dashboard/plans" className="cd-plan-action">
              Explore building plans <Icon name="arrow" size={16} />
            </Link>
          </div>
        </section>
      </div>

      <div className="cd-two-column cd-secondary-row">
        <section className="cd-panel cd-finance">
          <div className="cd-panel-heading">
            <div>
              <p className="cd-kicker">FINANCIAL SNAPSHOT</p>
              <h2>Project budgets</h2>
              <p>Planned budgets compared with recorded costs.</p>
            </div>
          </div>

          <div className="cd-finance-values">
            <div>
              <span>PLANNED BUDGET</span>
              <strong>{money.format(summary.budget)}</strong>
            </div>
            <div>
              <span>RECORDED ACTUAL COST</span>
              <strong>{money.format(summary.actualCost)}</strong>
            </div>
          </div>

          <div className="cd-finance-track">
            <span
              style={{
                width: `${
                  summary.budget > 0
                    ? Math.min(
                        100,
                        (summary.actualCost / summary.budget) * 100,
                      )
                    : 0
                }%`,
              }}
            />
          </div>
          <p className="cd-finance-note">
            Recorded actual cost is not the same as payments made.
            Payment tracking will be connected separately.
          </p>
        </section>

        <section className="cd-panel">
          <div className="cd-panel-heading">
            <div>
              <p className="cd-kicker">LOOKING AHEAD</p>
              <h2>Expected completion</h2>
              <p>Upcoming project end dates.</p>
            </div>
            <Icon name="calendar" size={21} />
          </div>

          {upcoming.length === 0 ? (
            <div className="cd-schedule-empty">
              No upcoming completion dates are available.
            </div>
          ) : (
            <div className="cd-schedule-list">
              {upcoming.map((project) => (
                <Link
                  href={`/dashboard/projects/${project.id}`}
                  key={project.id}
                  className="cd-schedule-item"
                >
                  <div>
                    <strong>{project.name}</strong>
                    <span>{statusLabel(project.status)}</span>
                  </div>
                  <time dateTime={project.expected_end_date ?? undefined}>
                    {dateLabel(project.expected_end_date)}
                  </time>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>

      <footer className="cd-footer">
        <span>ARCHIFY / CLIENT WORKSPACE</span>
        <span>BETTER VISIBILITY. BETTER BUILDING.</span>
      </footer>
    </div>
  );
}
