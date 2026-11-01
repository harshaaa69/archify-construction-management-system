"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import Sidebar from "@/components/dashboard/sidebar";
import Topbar from "@/components/dashboard/topbar";
import {
  deleteProject,
  getProject,
  getUsers,
} from "@/lib/api";
import {
  clearSession,
  getAccessToken,
  getStoredUser,
} from "@/lib/auth-storage";
import { User } from "@/types/auth";
import { Project } from "@/types/project";

import "../../dashboard.css";

export default function ProjectDetailPage() {
  const params = useParams();
  const router = useRouter();

  const projectId = params.id as string;

  const [user, setUser] = useState<User | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadProject() {
      const token = getAccessToken();
      const storedUser = getStoredUser();

      if (!token || !storedUser) {
        clearSession();
        router.replace("/login");
        return;
      }

      setUser(storedUser);

      try {
        const [projectData, userData] = await Promise.all([
          getProject(token, projectId),
          getUsers(token),
        ]);

        setProject(projectData);
        setUsers(userData);
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "Unable to load project",
        );
      } finally {
        setLoading(false);
      }
    }

    loadProject();
  }, [projectId, router]);

  function getUserName(userId: string | null) {
    if (!userId) {
      return "Not assigned";
    }

    const assignedUser = users.find((item) => item.id === userId);

    return assignedUser?.full_name || "Assigned user";
  }

  async function handleDelete() {
    const token = getAccessToken();

    if (!token || !project) {
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete "${project.name}"?`,
    );

    if (!confirmed) {
      return;
    }

    setDeleting(true);
    setError("");

    try {
      await deleteProject(token, project.id);
      router.replace("/dashboard/projects");
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to delete project",
      );
      setDeleting(false);
    }
  }

  if (!user) {
    return null;
  }

  const canManage =
    user.role === "client" || user.role === "admin";

  return (
    <div className="min-h-screen bg-[#f5f5f7]">
      <Sidebar role={user.role} />

      <div className="lg:pl-64">
        <Topbar user={user} />

        <main className="px-6 py-8 lg:px-10 lg:py-10">
          <div className="mx-auto max-w-7xl">
            <Link
              href="/dashboard/projects"
              className="text-sm font-medium text-[#0071e3]"
            >
              Back to projects
            </Link>

            {loading ? (
              <p className="mt-10 text-[#6e6e73]">
                Loading project...
              </p>
            ) : error && !project ? (
              <div className="mt-10 rounded-2xl bg-red-50 px-5 py-4 text-sm text-red-600">
                {error}
              </div>
            ) : project ? (
              <>
                <div className="mt-8 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
                  <div>
                    <p className="text-sm font-medium uppercase tracking-[0.16em] text-[#86868b]">
                      {project.project_type}
                    </p>

                    <h1 className="mt-3 text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">
                      {project.name}
                    </h1>

                    <p className="mt-3 text-[#6e6e73]">
                      {project.location}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <span className="rounded-full bg-white px-4 py-2 text-sm font-medium capitalize shadow-sm">
                      {project.status.replace("_", " ")}
                    </span>

                    <Link
                      href={`/dashboard/projects/${project.id}/progress`}
                      className="rounded-full border border-[#355c41] bg-[#355c41] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#294b35]"
                    >
                      Project progress
                    </Link>

                    {canManage && (
                      <>
                        <Link
                          href={`/dashboard/projects/${project.id}/edit`}
                          className="rounded-full bg-[#0071e3] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#0077ed]"
                        >
                          Edit project
                        </Link>

                        <button
                          type="button"
                          onClick={handleDelete}
                          disabled={deleting}
                          className="rounded-full border border-red-200 bg-white px-5 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                        >
                          {deleting
                            ? "Deleting..."
                            : "Delete project"}
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {error && (
                  <div className="mt-8 rounded-2xl bg-red-50 px-5 py-4 text-sm text-red-600">
                    {error}
                  </div>
                )}

                <section className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="rounded-[1.75rem] bg-white p-6 shadow-sm">
                    <p className="text-sm text-[#6e6e73]">
                      Progress
                    </p>

                    <p className="mt-4 text-4xl font-semibold">
                      {project.progress_percentage}%
                    </p>

                    <div className="mt-5 h-2 overflow-hidden rounded-full bg-[#f0f0f2]">
                      <div
                        className="h-full rounded-full bg-[#0071e3]"
                        style={{
                          width: `${project.progress_percentage}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="rounded-[1.75rem] bg-white p-6 shadow-sm">
                    <p className="text-sm text-[#6e6e73]">
                      Budget
                    </p>

                    <p className="mt-4 text-3xl font-semibold">
                      ₹
                      {Number(project.budget).toLocaleString(
                        "en-IN",
                      )}
                    </p>
                  </div>

                  <div className="rounded-[1.75rem] bg-white p-6 shadow-sm">
                    <p className="text-sm text-[#6e6e73]">
                      Actual Cost
                    </p>

                    <p className="mt-4 text-3xl font-semibold">
                      ₹
                      {Number(project.actual_cost).toLocaleString(
                        "en-IN",
                      )}
                    </p>
                  </div>

                  <div className="rounded-[1.75rem] bg-[#1d1d1f] p-6 text-white shadow-sm">
                    <p className="text-sm text-white/60">
                      Delay Risk
                    </p>

                    <p className="mt-4 text-3xl font-semibold">
                      --
                    </p>

                    <p className="mt-2 text-xs text-white/50">
                      Prediction not generated
                    </p>
                  </div>
                </section>

                <section className="mt-6 grid gap-6 lg:grid-cols-2">
                  <div className="rounded-[2rem] bg-white p-7 shadow-sm">
                    <h2 className="text-xl font-semibold">
                      Project information
                    </h2>

                    <div className="mt-7 space-y-5">
                      <div>
                        <p className="text-xs uppercase tracking-[0.12em] text-[#86868b]">
                          Description
                        </p>

                        <p className="mt-2 text-[#424245]">
                          {project.description ||
                            "No description provided"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs uppercase tracking-[0.12em] text-[#86868b]">
                          Start date
                        </p>

                        <p className="mt-2 font-medium">
                          {project.start_date || "Not defined"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs uppercase tracking-[0.12em] text-[#86868b]">
                          Expected completion
                        </p>

                        <p className="mt-2 font-medium">
                          {project.expected_end_date ||
                            "Not defined"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs uppercase tracking-[0.12em] text-[#86868b]">
                          Actual completion
                        </p>

                        <p className="mt-2 font-medium">
                          {project.actual_end_date ||
                            "Not completed"}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-[2rem] bg-white p-7 shadow-sm">
                    <h2 className="text-xl font-semibold">
                      Project team
                    </h2>

                    <div className="mt-7 space-y-5">
                      <div>
                        <p className="text-xs uppercase tracking-[0.12em] text-[#86868b]">
                          Architect
                        </p>

                        <p className="mt-2 font-medium">
                          {getUserName(project.architect_id)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs uppercase tracking-[0.12em] text-[#86868b]">
                          Civil Engineer
                        </p>

                        <p className="mt-2 font-medium">
                          {getUserName(
                            project.civil_engineer_id,
                          )}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs uppercase tracking-[0.12em] text-[#86868b]">
                          Contractor
                        </p>

                        <p className="mt-2 font-medium">
                          {getUserName(project.contractor_id)}
                        </p>
                      </div>
                    </div>
                  </div>
                </section>
              </>
            ) : null}
          </div>
        </main>
      </div>
    </div>
  );
}