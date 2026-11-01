"use client";
import "../dashboard.css";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import Sidebar from "@/components/dashboard/sidebar";
import Topbar from "@/components/dashboard/topbar";
import { getProjects } from "@/lib/api";
import {
  clearSession,
  getAccessToken,
  getStoredUser,
} from "@/lib/auth-storage";
import { User } from "@/types/auth";
import { Project } from "@/types/project";

export default function ProjectsPage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadProjects() {
      const token = getAccessToken();
      const storedUser = getStoredUser();

      if (!token || !storedUser) {
        clearSession();
        router.replace("/login");
        return;
      }

      setUser(storedUser);

      try {
        const data = await getProjects(token);
        setProjects(data);
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "Unable to load projects",
        );
      } finally {
        setLoading(false);
      }
    }

    loadProjects();
  }, [router]);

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
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
              <div>
                <p className="text-sm font-medium uppercase tracking-[0.16em] text-[#86868b]">
                  Projects
                </p>

                <h1 className="mt-3 text-4xl font-semibold tracking-[-0.04em] text-[#1d1d1f]">
                  Construction projects
                </h1>

                <p className="mt-3 text-[#6e6e73]">
                  Manage project details, progress, budgets and timelines.
                </p>
              </div>

              {(user.role === "client" || user.role === "admin") && (
                <Link
                  href="/dashboard/projects/new"
                  className="rounded-full bg-[#0071e3] px-6 py-3 text-center text-sm font-medium text-white transition hover:bg-[#0077ed]"
                >
                  Create project
                </Link>
              )}
            </div>

            {error && (
              <div className="mt-8 rounded-2xl bg-red-50 px-5 py-4 text-sm text-red-600">
                {error}
              </div>
            )}

            {loading ? (
              <div className="mt-12 text-sm text-[#6e6e73]">
                Loading projects...
              </div>
            ) : projects.length === 0 ? (
              <div className="mt-10 rounded-[2rem] bg-white px-8 py-16 text-center shadow-sm">
                <h2 className="text-2xl font-semibold tracking-tight">
                  No projects yet
                </h2>

                <p className="mx-auto mt-3 max-w-md text-[#6e6e73]">
                  Projects connected to your account will appear here.
                </p>
              </div>
            ) : (
              <div className="mt-10 grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
                {projects.map((project) => (
                  <Link
                    key={project.id}
                    href={`/dashboard/projects/${project.id}`}
                    className="rounded-[1.75rem] bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-sm text-[#86868b]">
                          {project.project_type}
                        </p>

                        <h2 className="mt-2 text-xl font-semibold tracking-tight">
                          {project.name}
                        </h2>
                      </div>

                      <span className="rounded-full bg-[#f5f5f7] px-3 py-1 text-xs font-medium capitalize text-[#424245]">
                        {project.status.replace("_", " ")}
                      </span>
                    </div>

                    <p className="mt-5 text-sm text-[#6e6e73]">
                      {project.location}
                    </p>

                    <div className="mt-6">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-[#86868b]">Progress</span>
                        <span className="font-medium">
                          {project.progress_percentage}%
                        </span>
                      </div>

                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#f0f0f2]">
                        <div
                          className="h-full rounded-full bg-[#0071e3]"
                          style={{
                            width: `${project.progress_percentage}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="mt-6 flex items-end justify-between">
                      <div>
                        <p className="text-xs uppercase tracking-[0.12em] text-[#86868b]">
                          Budget
                        </p>

                        <p className="mt-1 font-semibold">
                          ₹
                          {Number(project.budget).toLocaleString("en-IN")}
                        </p>
                      </div>

                      <span className="text-sm font-medium text-[#0071e3]">
                        View project
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}