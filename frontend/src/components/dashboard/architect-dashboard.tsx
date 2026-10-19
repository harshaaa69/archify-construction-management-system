
"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  CalendarDays,
  DraftingCompass,
  FileCheck2,
  FolderKanban,
  RefreshCw,
} from "lucide-react";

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

type PlanRecord = {
  plan: BuildingPlan;
  project: Project;
};

type PlanState = {
  records: PlanRecord[];
  loading: boolean;
  failedProjects: number;
};

const initialPlanState: PlanState = {
  records: [],
  loading: true,
  failedProjects: 0,
};

function formatStatus(value: string) {
  return value.replace(/_/g, " ");
}

function formatDate(value: string | null | undefined) {
  if (!value) return "Not scheduled";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not scheduled";
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function progress(value: number) {
  return Math.max(0, Math.min(100, Number(value) || 0));
}

function firstName(value: string) {
  return value.trim().split(/\s+/)[0] || "Architect";
}

function isPending(status: string) {
  return [
    "pending",
    "submitted",
    "under_review",
    "in_review",
  ].includes(status.toLowerCase());
}

export default function ArchitectDashboard({
  user,
  projects,
  token,
  onRefresh,
  refreshing,
  projectError,
}: Props) {
  const reducedMotion = useReducedMotion();

  const [planState, setPlanState] =
    useState<PlanState>(initialPlanState);

  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadPlans() {
      if (projects.length === 0) {
        if (!cancelled) {
          setPlanState({
            records: [],
            loading: false,
            failedProjects: 0,
          });
        }

        return;
      }

      const results = await Promise.allSettled(
        projects.map((project) =>
          getBuildingPlans(token, project.id),
        ),
      );

      if (cancelled) return;

      const records: PlanRecord[] = [];
      let failedProjects = 0;

      results.forEach((result, index) => {
        if (result.status === "fulfilled") {
          result.value.forEach((plan) => {
            records.push({
              plan,
              project: projects[index],
            });
          });
        } else {
          failedProjects += 1;
        }
      });

      setPlanState({
        records,
        loading: false,
        failedProjects,
      });
    }

    loadPlans();

    return () => {
      cancelled = true;
    };
  }, [projects, token, reload]);

  const overview = useMemo(() => {
    const active = projects.filter((project) =>
      ["planning", "in_progress", "on_hold"].includes(
        project.status,
      ),
    ).length;

    const completed = projects.filter(
      (project) => project.status === "completed",
    ).length;

    const averageProgress = projects.length
      ? Math.round(
          projects.reduce(
            (total, project) =>
              total + progress(project.progress_percentage),
            0,
          ) / projects.length,
        )
      : 0;

    const approvedPlans = planState.records.filter(
      ({ plan }) =>
        String(plan.status).toLowerCase() === "approved",
    ).length;

    const pendingPlans = planState.records.filter(
      ({ plan }) => isPending(String(plan.status)),
    ).length;

    return {
      totalProjects: projects.length,
      active,
      completed,
      averageProgress,
      approvedPlans,
      pendingPlans,
      totalPlans: planState.records.length,
    };
  }, [projects, planState.records]);

  const recentProjects = useMemo(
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

  const upcomingProjects = useMemo(
    () =>
      projects
        .filter(
          (project) =>
            project.expected_end_date &&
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
    [projects],
  );

  async function refreshDashboard() {
    await onRefresh();
    setReload((current) => current + 1);
  }

  const entrance = reducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 18 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.55 },
      };

  return (
    <div className="ad-wrap">
      <motion.header className="ad-intro" {...entrance}>
        <div>
          <p className="ad-kicker">
            ARCHIFY / ARCHITECT WORKSPACE
          </p>

          <h1>
            Design with
            <br />
            <em>perspective.</em>
          </h1>

          <p className="ad-intro-description">
            Welcome back, {firstName(user.full_name)}.
            Track your projects, building plans and upcoming
            milestones from one connected workspace.
          </p>
        </div>

        <div className="ad-actions">
          <button
            type="button"
            onClick={refreshDashboard}
            disabled={refreshing}
            className="ad-button-outline"
          >
            <RefreshCw size={16} />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>

          <Link
            href="/dashboard/plans"
            className="ad-button-primary"
          >
            Building plans
            <ArrowRight size={16} />
          </Link>
        </div>
      </motion.header>

      {projectError && (
        <div className="ad-error" role="alert">
          <span>{projectError}</span>

          <button
            type="button"
            onClick={refreshDashboard}
            disabled={refreshing}
          >
            Retry
          </button>
        </div>
      )}

      <motion.section className="ad-hero" {...entrance}>
        <div className="ad-hero-content">
          <span className="ad-hero-overline">
            THE ARCHITECT&apos;S DESK
          </span>

          <h2>
            From concept
            <br />
            <em>to creation.</em>
          </h2>

          <p>
            Every project begins with a vision. Keep the
            plans, progress and next steps within reach.
          </p>

          <Link href="/dashboard/projects">
            Explore projects <ArrowRight size={17} />
          </Link>
        </div>

        <div
          className="ad-hero-grid"
          aria-hidden="true"
        />

        <DraftingCompass
          className="ad-hero-symbol"
          size={210}
          strokeWidth={0.65}
          aria-hidden="true"
        />

        <span className="ad-hero-index">
          ARCHIFY / STUDIO 03
        </span>
      </motion.section>

      <div className="ad-section-heading">
        <div>
          <p className="ad-kicker">WORKSPACE ANALYTICS</p>
          <h2>Studio overview</h2>
        </div>

        <span>LIVE PROJECT DATA</span>
      </div>

      <section className="ad-metrics">
        <article className="ad-metric">
          <div className="ad-metric-label">
            <span>Accessible projects</span>
            <FolderKanban size={18} />
          </div>

          <strong>{overview.totalProjects}</strong>
          <p>{overview.active} active or in planning</p>
        </article>

        <article className="ad-metric">
          <div className="ad-metric-label">
            <span>Building plans</span>
            <DraftingCompass size={18} />
          </div>

          <strong>
            {planState.loading
              ? "..."
              : overview.totalPlans}
          </strong>

          <p>
            Plans retrieved across accessible projects
          </p>
        </article>

        <article className="ad-metric">
          <div className="ad-metric-label">
            <span>Pending plan review</span>
            <FileCheck2 size={18} />
          </div>

          <strong>
            {planState.loading
              ? "..."
              : overview.pendingPlans}
          </strong>

          <p>Plans awaiting a review decision</p>
        </article>

        <article className="ad-metric ad-metric-dark">
          <div className="ad-metric-label">
            <span>Average project progress</span>
            <span>04</span>
          </div>

          <strong>
            {overview.averageProgress}
            <small>%</small>
          </strong>

          <div className="ad-progress-track">
            <span
              style={{
                width: `${overview.averageProgress}%`,
              }}
            />
          </div>
        </article>
      </section>

      <div className="ad-columns">
        <section className="ad-panel">
          <div className="ad-panel-heading">
            <div>
              <p className="ad-kicker">
                PROJECT PORTFOLIO
              </p>
              <h2>Recent projects</h2>
              <p>
                Latest updates from accessible projects.
              </p>
            </div>

            <Link href="/dashboard/projects">
              View all <ArrowRight size={16} />
            </Link>
          </div>

          {recentProjects.length === 0 ? (
            <div className="ad-empty">
              <FolderKanban
                size={31}
                strokeWidth={1.3}
              />

              <h3>No projects available yet</h3>

              <p>
                Projects accessible to your account
                will appear here.
              </p>
            </div>
          ) : (
            <div className="ad-project-list">
              {recentProjects.map((project, index) => (
                <Link
                  key={project.id}
                  href={`/dashboard/projects/${project.id}`}
                  className="ad-project"
                >
                  <span className="ad-project-index">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <div className="ad-project-details">
                    <strong>{project.name}</strong>

                    <span>
                      {project.location ||
                        "Location not specified"}
                      {" · "}
                      {formatStatus(project.status)}
                    </span>

                    <div className="ad-project-track">
                      <span
                        style={{
                          width: `${progress(
                            project.progress_percentage,
                          )}%`,
                        }}
                      />
                    </div>
                  </div>

                  <strong className="ad-project-progress">
                    {progress(
                      project.progress_percentage,
                    )}
                    %
                  </strong>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="ad-panel">
          <div className="ad-panel-heading">
            <div>
              <p className="ad-kicker">
                DRAWING REGISTER
              </p>

              <h2>Plan status</h2>

              <p>
                Overview of retrieved building plans.
              </p>
            </div>

            <Link href="/dashboard/plans">
              Open <ArrowRight size={16} />
            </Link>
          </div>

          <div className="ad-plan-feature">
            <div className="ad-plan-feature-icon">
              <DraftingCompass size={26} />
            </div>

            <span>Total building plans</span>

            <strong>
              {planState.loading
                ? "..."
                : overview.totalPlans}
            </strong>
          </div>

          <div className="ad-plan-breakdown">
            <div>
              <span
                className="ad-status-dot ad-approved"
              />
              <span>Approved</span>

              <strong>
                {planState.loading
                  ? "..."
                  : overview.approvedPlans}
              </strong>
            </div>

            <div>
              <span
                className="ad-status-dot ad-pending"
              />
              <span>Pending review</span>

              <strong>
                {planState.loading
                  ? "..."
                  : overview.pendingPlans}
              </strong>
            </div>

            <div>
              <span
                className="ad-status-dot ad-other"
              />
              <span>Other statuses</span>

              <strong>
                {planState.loading
                  ? "..."
                  : overview.totalPlans -
                    overview.approvedPlans -
                    overview.pendingPlans}
              </strong>
            </div>
          </div>

          {!planState.loading &&
            planState.failedProjects > 0 && (
              <p className="ad-warning">
                Plan records could not be retrieved for{" "}
                {planState.failedProjects} project(s).
                The totals may be incomplete.
              </p>
            )}

          <Link
            className="ad-panel-action"
            href="/dashboard/plans"
          >
            Manage building plans
            <ArrowRight size={16} />
          </Link>
        </section>
      </div>

      <section className="ad-panel ad-schedule-panel">
        <div className="ad-panel-heading">
          <div>
            <p className="ad-kicker">
              LOOKING AHEAD
            </p>

            <h2>Upcoming project deadlines</h2>

            <p>
              Expected completion dates for active
              projects.
            </p>
          </div>

          <CalendarDays size={21} />
        </div>

        {upcomingProjects.length === 0 ? (
          <div className="ad-empty ad-schedule-empty">
            <CalendarDays
              size={28}
              strokeWidth={1.3}
            />

            <h3>No scheduled completions</h3>

            <p>
              Upcoming project deadlines will
              appear here.
            </p>
          </div>
        ) : (
          <div className="ad-schedule-list">
            {upcomingProjects.map((project) => (
              <Link
                key={project.id}
                href={`/dashboard/projects/${project.id}`}
                className="ad-schedule-row"
              >
                <div>
                  <strong>{project.name}</strong>
                  <span>
                    {formatStatus(project.status)}
                  </span>
                </div>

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
              </Link>
            ))}
          </div>
        )}
      </section>

      <footer className="ad-footer">
        <span>ARCHIFY / ARCHITECT STUDIO</span>
        <span>DESIGN. DETAIL. DELIVER.</span>
      </footer>
    </div>
  );
}
