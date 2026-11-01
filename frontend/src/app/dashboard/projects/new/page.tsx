"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { createProject } from "@/lib/api";
import {
  clearSession,
  getAccessToken,
  getStoredUser,
} from "@/lib/auth-storage";

import "../../dashboard.css";

export default function CreateProjectPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [projectType, setProjectType] = useState("");
  const [budget, setBudget] = useState("");
  const [startDate, setStartDate] = useState("");
  const [expectedEndDate, setExpectedEndDate] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = getAccessToken();
    const storedUser = getStoredUser();

    if (!token || !storedUser) {
      clearSession();
      router.replace("/login");
      return;
    }

    if (
      storedUser.role !== "client" &&
      storedUser.role !== "admin"
    ) {
      router.replace("/dashboard/projects");
    }
  }, [router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const token = getAccessToken();
    const storedUser = getStoredUser();

    if (!token || !storedUser) {
      clearSession();
      router.replace("/login");
      return;
    }

    if (
      storedUser.role !== "client" &&
      storedUser.role !== "admin"
    ) {
      router.replace("/dashboard/projects");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const project = await createProject(token, {
        name,
        description: description || null,
        location,
        project_type: projectType,
        budget: Number(budget),
        start_date: startDate || null,
        expected_end_date: expectedEndDate || null,
      });

      router.push(`/dashboard/projects/${project.id}`);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to create project",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f5f5f7] px-6 py-12">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/dashboard/projects"
          className="text-sm font-medium text-[#0071e3]"
        >
          Back to projects
        </Link>

        <div className="mt-8 rounded-[2rem] bg-white p-8 shadow-sm sm:p-10">
          <p className="text-sm font-medium uppercase tracking-[0.16em] text-[#86868b]">
            New Project
          </p>

          <h1 className="mt-3 text-4xl font-semibold tracking-[-0.04em]">
            Create construction project
          </h1>

          <form onSubmit={handleSubmit} className="mt-10 space-y-6">
            <div>
              <label
                htmlFor="name"
                className="mb-2 block text-sm font-medium"
              >
                Project name
              </label>

              <input
                id="name"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="h-12 w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-4 outline-none focus:border-[#0071e3]"
                placeholder="Green Valley Residence"
              />
            </div>

            <div>
              <label
                htmlFor="description"
                className="mb-2 block text-sm font-medium"
              >
                Description
              </label>

              <textarea
                id="description"
                value={description}
                onChange={(event) =>
                  setDescription(event.target.value)
                }
                className="min-h-28 w-full resize-none rounded-xl border border-black/10 bg-[#f5f5f7] p-4 outline-none focus:border-[#0071e3]"
                placeholder="Project description"
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="location"
                  className="mb-2 block text-sm font-medium"
                >
                  Location
                </label>

                <input
                  id="location"
                  required
                  value={location}
                  onChange={(event) =>
                    setLocation(event.target.value)
                  }
                  className="h-12 w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-4 outline-none focus:border-[#0071e3]"
                  placeholder="Mysuru, Karnataka"
                />
              </div>

              <div>
                <label
                  htmlFor="type"
                  className="mb-2 block text-sm font-medium"
                >
                  Project type
                </label>

                <input
                  id="type"
                  required
                  value={projectType}
                  onChange={(event) =>
                    setProjectType(event.target.value)
                  }
                  className="h-12 w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-4 outline-none focus:border-[#0071e3]"
                  placeholder="Residential"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="budget"
                className="mb-2 block text-sm font-medium"
              >
                Project budget
              </label>

              <input
                id="budget"
                type="number"
                min="1"
                required
                value={budget}
                onChange={(event) =>
                  setBudget(event.target.value)
                }
                className="h-12 w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-4 outline-none focus:border-[#0071e3]"
                placeholder="4500000"
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="startDate"
                  className="mb-2 block text-sm font-medium"
                >
                  Start date
                </label>

                <input
                  id="startDate"
                  type="date"
                  value={startDate}
                  onChange={(event) =>
                    setStartDate(event.target.value)
                  }
                  className="h-12 w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-4 outline-none focus:border-[#0071e3]"
                />
              </div>

              <div>
                <label
                  htmlFor="endDate"
                  className="mb-2 block text-sm font-medium"
                >
                  Expected completion
                </label>

                <input
                  id="endDate"
                  type="date"
                  value={expectedEndDate}
                  onChange={(event) =>
                    setExpectedEndDate(event.target.value)
                  }
                  className="h-12 w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-4 outline-none focus:border-[#0071e3]"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="h-12 w-full rounded-xl bg-[#0071e3] font-medium text-white transition hover:bg-[#0077ed] disabled:opacity-60"
            >
              {loading ? "Creating project..." : "Create project"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}