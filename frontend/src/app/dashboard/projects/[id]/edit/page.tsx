"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import {
  getProject,
  getUsers,
  updateProject,
} from "@/lib/api";
import {
  clearSession,
  getAccessToken,
  getStoredUser,
} from "@/lib/auth-storage";
import { User } from "@/types/auth";
import {
  Project,
  ProjectStatus,
} from "@/types/project";

import "../../../dashboard.css";

export default function EditProjectPage() {
  const params = useParams();
  const router = useRouter();

  const projectId = params.id as string;

  const [user, setUser] = useState<User | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [architects, setArchitects] = useState<User[]>([]);
  const [engineers, setEngineers] = useState<User[]>([]);
  const [contractors, setContractors] = useState<User[]>([]);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [projectType, setProjectType] = useState("");
  const [budget, setBudget] = useState("");
  const [actualCost, setActualCost] = useState("");
  const [progress, setProgress] = useState("0");
  const [status, setStatus] = useState<ProjectStatus>("planning");
  const [startDate, setStartDate] = useState("");
  const [expectedEndDate, setExpectedEndDate] = useState("");
  const [actualEndDate, setActualEndDate] = useState("");
  const [architectId, setArchitectId] = useState("");
  const [engineerId, setEngineerId] = useState("");
  const [contractorId, setContractorId] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function initializePage() {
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
        router.replace(`/dashboard/projects/${projectId}`);
        return;
      }

      setUser(storedUser);

      try {
        const [
          projectData,
          architectData,
          engineerData,
          contractorData,
        ] = await Promise.all([
          getProject(token, projectId),
          getUsers(token, "architect"),
          getUsers(token, "civil_engineer"),
          getUsers(token, "contractor"),
        ]);

        setProject(projectData);
        setArchitects(architectData);
        setEngineers(engineerData);
        setContractors(contractorData);

        setName(projectData.name);
        setDescription(projectData.description || "");
        setLocation(projectData.location);
        setProjectType(projectData.project_type);
        setBudget(projectData.budget);
        setActualCost(projectData.actual_cost);
        setProgress(String(projectData.progress_percentage));
        setStatus(projectData.status);
        setStartDate(projectData.start_date || "");
        setExpectedEndDate(projectData.expected_end_date || "");
        setActualEndDate(projectData.actual_end_date || "");
        setArchitectId(projectData.architect_id || "");
        setEngineerId(projectData.civil_engineer_id || "");
        setContractorId(projectData.contractor_id || "");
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

    initializePage();
  }, [projectId, router]);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    const token = getAccessToken();

    if (!token) {
      clearSession();
      router.replace("/login");
      return;
    }

    setSaving(true);
    setError("");

    try {
      await updateProject(
        token,
        projectId,
        {
          name,
          description: description || null,
          location,
          project_type: projectType,
          budget: Number(budget),
          actual_cost: Number(actualCost),
          progress_percentage: Number(progress),
          status,
          start_date: startDate || null,
          expected_end_date: expectedEndDate || null,
          actual_end_date: actualEndDate || null,
          architect_id: architectId || null,
          civil_engineer_id: engineerId || null,
          contractor_id: contractorId || null,
        },
      );

      router.push(`/dashboard/projects/${projectId}`);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to update project",
      );
    } finally {
      setSaving(false);
    }
  }

  if (!user || loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f5f5f7]">
        <p className="text-sm text-[#6e6e73]">
          Loading project...
        </p>
      </main>
    );
  }

  if (!project) {
    return null;
  }

  return (
    <main className="min-h-screen bg-[#f5f5f7] px-6 py-12">
      <div className="mx-auto max-w-4xl">
        <Link
          href={`/dashboard/projects/${projectId}`}
          className="text-sm font-medium text-[#0071e3]"
        >
          Back to project
        </Link>

        <div className="mt-8 rounded-[2rem] bg-white p-8 shadow-sm sm:p-10">
          <p className="text-sm font-medium uppercase tracking-[0.16em] text-[#86868b]">
            Project Management
          </p>

          <h1 className="mt-3 text-4xl font-semibold tracking-[-0.04em]">
            Edit project
          </h1>

          <form onSubmit={handleSubmit} className="mt-10 space-y-6">
            <div>
              <label className="mb-2 block text-sm font-medium">
                Project name
              </label>

              <input
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="h-12 w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-4 outline-none focus:border-[#0071e3]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Description
              </label>

              <textarea
                value={description}
                onChange={(event) =>
                  setDescription(event.target.value)
                }
                className="min-h-28 w-full resize-none rounded-xl border border-black/10 bg-[#f5f5f7] p-4 outline-none focus:border-[#0071e3]"
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium">
                  Location
                </label>

                <input
                  required
                  value={location}
                  onChange={(event) =>
                    setLocation(event.target.value)
                  }
                  className="h-12 w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-4 outline-none focus:border-[#0071e3]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Project type
                </label>

                <input
                  required
                  value={projectType}
                  onChange={(event) =>
                    setProjectType(event.target.value)
                  }
                  className="h-12 w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-4 outline-none focus:border-[#0071e3]"
                />
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-3">
              <div>
                <label className="mb-2 block text-sm font-medium">
                  Status
                </label>

                <select
                  value={status}
                  onChange={(event) =>
                    setStatus(event.target.value as ProjectStatus)
                  }
                  className="h-12 w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-4 outline-none focus:border-[#0071e3]"
                >
                  <option value="planning">Planning</option>
                  <option value="in_progress">In Progress</option>
                  <option value="on_hold">On Hold</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Progress %
                </label>

                <input
                  type="number"
                  min="0"
                  max="100"
                  value={progress}
                  onChange={(event) =>
                    setProgress(event.target.value)
                  }
                  className="h-12 w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-4 outline-none focus:border-[#0071e3]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Budget
                </label>

                <input
                  type="number"
                  min="1"
                  value={budget}
                  onChange={(event) =>
                    setBudget(event.target.value)
                  }
                  className="h-12 w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-4 outline-none focus:border-[#0071e3]"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Actual cost
              </label>

              <input
                type="number"
                min="0"
                value={actualCost}
                onChange={(event) =>
                  setActualCost(event.target.value)
                }
                className="h-12 w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-4 outline-none focus:border-[#0071e3]"
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-3">
              <div>
                <label className="mb-2 block text-sm font-medium">
                  Start date
                </label>

                <input
                  type="date"
                  value={startDate}
                  onChange={(event) =>
                    setStartDate(event.target.value)
                  }
                  className="h-12 w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-4 outline-none focus:border-[#0071e3]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Expected completion
                </label>

                <input
                  type="date"
                  value={expectedEndDate}
                  onChange={(event) =>
                    setExpectedEndDate(event.target.value)
                  }
                  className="h-12 w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-4 outline-none focus:border-[#0071e3]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Actual completion
                </label>

                <input
                  type="date"
                  value={actualEndDate}
                  onChange={(event) =>
                    setActualEndDate(event.target.value)
                  }
                  className="h-12 w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-4 outline-none focus:border-[#0071e3]"
                />
              </div>
            </div>

            <div className="border-t border-black/5 pt-8">
              <h2 className="text-xl font-semibold">
                Project team
              </h2>

              <div className="mt-6 grid gap-5 sm:grid-cols-3">
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Architect
                  </label>

                  <select
                    value={architectId}
                    onChange={(event) =>
                      setArchitectId(event.target.value)
                    }
                    className="h-12 w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-4 outline-none focus:border-[#0071e3]"
                  >
                    <option value="">Not assigned</option>

                    {architects.map((architect) => (
                      <option
                        key={architect.id}
                        value={architect.id}
                      >
                        {architect.full_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Civil Engineer
                  </label>

                  <select
                    value={engineerId}
                    onChange={(event) =>
                      setEngineerId(event.target.value)
                    }
                    className="h-12 w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-4 outline-none focus:border-[#0071e3]"
                  >
                    <option value="">Not assigned</option>

                    {engineers.map((engineer) => (
                      <option
                        key={engineer.id}
                        value={engineer.id}
                      >
                        {engineer.full_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Contractor
                  </label>

                  <select
                    value={contractorId}
                    onChange={(event) =>
                      setContractorId(event.target.value)
                    }
                    className="h-12 w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-4 outline-none focus:border-[#0071e3]"
                  >
                    <option value="">Not assigned</option>

                    {contractors.map((contractor) => (
                      <option
                        key={contractor.id}
                        value={contractor.id}
                      >
                        {contractor.full_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {error && (
              <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="h-12 w-full rounded-xl bg-[#0071e3] font-medium text-white transition hover:bg-[#0077ed] disabled:opacity-60"
            >
              {saving ? "Saving changes..." : "Save changes"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}