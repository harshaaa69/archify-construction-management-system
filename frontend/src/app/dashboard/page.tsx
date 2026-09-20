"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import Sidebar from "@/components/dashboard/sidebar";
import Topbar from "@/components/dashboard/topbar";
import {
  getCurrentUser,
  getProjects,
} from "@/lib/api";
import {
  clearSession,
  getAccessToken,
  getStoredUser,
  updateStoredUser,
} from "@/lib/auth-storage";
import { User } from "@/types/auth";
import { Project } from "@/types/project";

export default function DashboardPage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function initializeDashboard() {
      const token = getAccessToken();

      if (!token) {
        clearSession();
        router.replace("/login");
        return;
      }

      const storedUser = getStoredUser();

      if (storedUser) {
        setUser(storedUser);
      }

      try {
        const [currentUser, projectData] = await Promise.all([
          getCurrentUser(token),
          getProjects(token),
        ]);

        updateStoredUser(currentUser);
        setUser(currentUser);
        setProjects(projectData);
      } catch {
        clearSession();
        router.replace("/login");
      } finally {
        setLoading(false);
      }
    }

    initializeDashboard();
  }, [router]);

  const statistics = useMemo(() => {
    const totalProjects = projects.length;

    const activeProjects = projects.filter(
      (project) =>
        project.status === "planning" ||
        project.status === "in_progress" ||
        project.status === "on_hold",
    ).length;

    const averageProgress =
      totalProjects > 0
        ? Math.round(
            projects.reduce(
              (total, project) =>
                total + project.progress_percentage,
              0,
            ) / totalProjects,
          )
        : 0;

    const totalBudget = projects.reduce(
      (total, project) =>
        total + Number(project.budget),
      0,
    );

    return {
      totalProjects,
      activeProjects,
      averageProgress,
      totalBudget,
    };
  }, [projects]);

  const recentProjects = projects.slice(0, 4);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f5f5f7]">
        <p className="text-sm font-medium text-[#6e6e73]">
          Loading workspace...
        </p>
      </main>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#f5f5f7]">
      <Sidebar role={user.role} />

      <div className="lg:pl-64">
        <Topbar user={user} />

        <main className="px-6 py-8 lg:px-10 lg:py-10">
          <div className="mx-auto max-w-7xl">
            <div className="flex flex-col gap-3">
              <p className="text-sm font-medium uppercase tracking-[0.16em] text-[#86868b]">
                Dashboard
              </p>

              <h1 className="text-4xl font-semibold tracking-[-0.04em] text-[#1d1d1f] sm:text-5xl">
                Project overview
              </h1>

              <p className="max-w-2xl text-[#6e6e73]">
                Monitor construction activity, project progress,
                budgets and important updates from one workspace.
              </p>
            </div>

            <section className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-[1.75rem] bg-white p-6 shadow-sm">
                <p className="text-sm font-medium text-[#6e6e73]">
                  Total Projects
                </p>

                <p className="mt-5 text-4xl font-semibold tracking-tight">
                  {statistics.totalProjects}
                </p>

                <p className="mt-2 text-sm text-[#86868b]">
                  Projects connected to your account
                </p>
              </div>

              <div className="rounded-[1.75rem] bg-white p-6 shadow-sm">
                <p className="text-sm font-medium text-[#6e6e73]">
                  Active Projects
                </p>

                <p className="mt-5 text-4xl font-semibold tracking-tight">
                  {statistics.activeProjects}
                </p>

                <p className="mt-2 text-sm text-[#86868b]">
                  Currently active or under planning
                </p>
              </div>

              <div className="rounded-[1.75rem] bg-white p-6 shadow-sm">
                <p className="text-sm font-medium text-[#6e6e73]">
                  Average Progress
                </p>

                <p className="mt-5 text-4xl font-semibold tracking-tight">
                  {statistics.averageProgress}%
                </p>

                <p className="mt-2 text-sm text-[#86868b]">
                  Across available projects
                </p>
              </div>

              <div className="rounded-[1.75rem] bg-[#1d1d1f] p-6 text-white shadow-sm">
                <p className="text-sm font-medium text-white/60">
                  Total Budget
                </p>

                <p className="mt-5 text-3xl font-semibold tracking-tight">
                  ₹
                  {statistics.totalBudget.toLocaleString(
                    "en-IN",
                  )}
                </p>

                <p className="mt-2 text-sm text-white/50">
                  Combined project budget
                </p>
              </div>
            </section>

            <section className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
              <div className="rounded-[2rem] bg-white p-7 shadow-sm">
                <div>
                  <p className="text-sm font-medium text-[#6e6e73]">
                    Recent Projects
                  </p>

                  <h2 className="mt-2 text-2xl font-semibold tracking-tight">
                    Project activity
                  </h2>
                </div>

                {recentProjects.length === 0 ? (
                  <div className="flex h-64 items-center justify-center">
                    <div className="text-center">
                      <p className="font-medium text-[#1d1d1f]">
                        No projects yet
                      </p>

                      <p className="mt-2 text-sm text-[#86868b]">
                        Project activity will appear here.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="mt-7 divide-y divide-black/5">
                    {recentProjects.map((project) => (
                      <button
                        key={project.id}
                        type="button"
                        onClick={() =>
                          router.push(
                            `/dashboard/projects/${project.id}`,
                          )
                        }
                        className="flex w-full items-center justify-between gap-5 py-5 text-left"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[#1d1d1f]">
                            {project.name}
                          </p>

                          <p className="mt-1 text-sm text-[#86868b]">
                            {project.location}
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="font-medium">
                            {project.progress_percentage}%
                          </p>

                          <p className="mt-1 text-xs capitalize text-[#86868b]">
                            {project.status.replace("_", " ")}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-[2rem] bg-white p-7 shadow-sm">
                <p className="text-sm font-medium text-[#6e6e73]">
                  Account
                </p>

                <div className="mt-7 space-y-5">
                  <div>
                    <p className="text-xs uppercase tracking-[0.12em] text-[#86868b]">
                      Name
                    </p>

                    <p className="mt-1 font-medium">
                      {user.full_name}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs uppercase tracking-[0.12em] text-[#86868b]">
                      Role
                    </p>

                    <p className="mt-1 font-medium capitalize">
                      {user.role.replace("_", " ")}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs uppercase tracking-[0.12em] text-[#86868b]">
                      Email
                    </p>

                    <p className="mt-1 font-medium">
                      {user.email}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs uppercase tracking-[0.12em] text-[#86868b]">
                      Account status
                    </p>

                    <p className="mt-1 font-medium">
                      {user.is_active
                        ? "Active"
                        : "Inactive"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs uppercase tracking-[0.12em] text-[#86868b]">
                      Verification
                    </p>

                    <p className="mt-1 font-medium">
                      {user.is_verified
                        ? "Verified"
                        : "Pending verification"}
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}