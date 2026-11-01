"use client";

import {
  FormEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";

import Sidebar from "@/components/dashboard/sidebar";
import Topbar from "@/components/dashboard/topbar";
import {
  downloadBuildingPlan,
  getBuildingPlanReviews,
  getBuildingPlans,
  getProjects,
  updateBuildingPlanStatus,
  uploadBuildingPlan,
} from "@/lib/api";
import {
  clearSession,
  getAccessToken,
  getStoredUser,
} from "@/lib/auth-storage";
import { User } from "@/types/auth";
import {
  BuildingPlan,
  BuildingPlanReview,
  PlanStatus,
} from "@/types/building-plan";
import { Project } from "@/types/project";

interface PlanAction {
  planId: string;
  status: PlanStatus;
  title: string;
  description: string;
  buttonLabel: string;
  noteRequired: boolean;
}

import "../dashboard.css";

export default function BuildingPlansPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [plans, setPlans] = useState<BuildingPlan[]>([]);
  const [planReviews, setPlanReviews] = useState<
    Record<string, BuildingPlanReview[]>
  >({});
  const [expandedHistory, setExpandedHistory] = useState<
    Record<string, boolean>
  >({});

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);

  const [activeAction, setActiveAction] =
    useState<PlanAction | null>(null);
  const [reviewNote, setReviewNote] = useState("");

  const [loading, setLoading] = useState(true);
  const [plansLoading, setPlansLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [historyLoading, setHistoryLoading] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function initializePage() {
      const token = getAccessToken();
      const storedUser = getStoredUser();

      if (!token || !storedUser) {
        clearSession();
        router.replace("/login");
        return;
      }

      try {
        const projectData = await getProjects(token);

        setUser(storedUser);
        setProjects(projectData);

        if (projectData.length > 0) {
          setSelectedProjectId(projectData[0].id);
        }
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

    initializePage();
  }, [router]);

  useEffect(() => {
    if (!selectedProjectId) {
      return;
    }

    async function loadPlans() {
      const token = getAccessToken();

      if (!token) {
        clearSession();
        router.replace("/login");
        return;
      }

      setPlansLoading(true);
      setError("");
      setActiveAction(null);
      setReviewNote("");
      setPlanReviews({});
      setExpandedHistory({});

      try {
        const planData = await getBuildingPlans(
          token,
          selectedProjectId,
        );

        setPlans(planData);
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "Unable to load building plans",
        );
      } finally {
        setPlansLoading(false);
      }
    }

    loadPlans();
  }, [selectedProjectId, router]);

  async function refreshPlans() {
    const token = getAccessToken();

    if (!token || !selectedProjectId) {
      return;
    }

    const planData = await getBuildingPlans(
      token,
      selectedProjectId,
    );

    setPlans(planData);
  }

  async function refreshPlanHistory(planId: string) {
    const token = getAccessToken();

    if (!token || !selectedProjectId) {
      return;
    }

    const reviews = await getBuildingPlanReviews(
      token,
      selectedProjectId,
      planId,
    );

    setPlanReviews((current) => ({
      ...current,
      [planId]: reviews,
    }));
  }

  async function handleHistoryToggle(planId: string) {
    const isOpen = expandedHistory[planId];

    if (isOpen) {
      setExpandedHistory((current) => ({
        ...current,
        [planId]: false,
      }));

      return;
    }

    setExpandedHistory((current) => ({
      ...current,
      [planId]: true,
    }));

    if (planReviews[planId]) {
      return;
    }

    setHistoryLoading(planId);
    setError("");

    try {
      await refreshPlanHistory(planId);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to load approval history",
      );
    } finally {
      setHistoryLoading("");
    }
  }

  async function handleUpload(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    const token = getAccessToken();

    if (!token || !selectedProjectId || !file) {
      setError("Please select a building plan file");
      return;
    }

    setUploading(true);
    setError("");

    try {
      await uploadBuildingPlan(
        token,
        selectedProjectId,
        title,
        description,
        file,
      );

      setTitle("");
      setDescription("");
      setFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      await refreshPlans();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to upload building plan",
      );
    } finally {
      setUploading(false);
    }
  }

  function openAction(action: PlanAction) {
    setActiveAction(action);
    setReviewNote("");
    setError("");
  }

  function closeAction() {
    setActiveAction(null);
    setReviewNote("");
  }

  async function confirmAction() {
    const token = getAccessToken();

    if (
      !token ||
      !selectedProjectId ||
      !activeAction
    ) {
      return;
    }

    if (
      activeAction.noteRequired &&
      !reviewNote.trim()
    ) {
      setError("Please enter a review note");
      return;
    }

    setUpdating(true);
    setError("");

    try {
      const planId = activeAction.planId;

      await updateBuildingPlanStatus(
        token,
        selectedProjectId,
        planId,
        activeAction.status,
        reviewNote.trim() || null,
      );

      closeAction();

      await Promise.all([
        refreshPlans(),
        refreshPlanHistory(planId),
      ]);

      setExpandedHistory((current) => ({
        ...current,
        [planId]: true,
      }));
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to update plan status",
      );
    } finally {
      setUpdating(false);
    }
  }

  async function handleDownload(plan: BuildingPlan) {
    const token = getAccessToken();

    if (!token || !selectedProjectId) {
      return;
    }

    setError("");

    try {
      await downloadBuildingPlan(
        token,
        selectedProjectId,
        plan.id,
        plan.original_file_name,
      );
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to download plan",
      );
    }
  }

  function getStatusLabel(status: PlanStatus) {
    return status
      .split("_")
      .map(
        (word) =>
          word.charAt(0).toUpperCase() +
          word.slice(1),
      )
      .join(" ");
  }

  function getRoleLabel(role: string) {
    return role
      .split("_")
      .map(
        (word) =>
          word.charAt(0).toUpperCase() +
          word.slice(1),
      )
      .join(" ");
  }

  function formatDateTime(value: string) {
    return new Date(value).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  function canUpload() {
    return (
      user?.role === "architect" ||
      user?.role === "client" ||
      user?.role === "admin"
    );
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f5f5f7]">
        <p className="text-sm text-[#6e6e73]">
          Loading building plans...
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
            <div>
              <p className="text-sm font-medium uppercase tracking-[0.16em] text-[#86868b]">
                Building Plans
              </p>

              <h1 className="mt-3 text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">
                Plan management
              </h1>

              <p className="mt-3 max-w-2xl text-[#6e6e73]">
                Upload, review and manage building plan
                versions and approvals.
              </p>
            </div>

            <div className="mt-10">
              <label
                htmlFor="project"
                className="mb-2 block text-sm font-medium"
              >
                Select project
              </label>

              <select
                id="project"
                value={selectedProjectId}
                onChange={(event) =>
                  setSelectedProjectId(
                    event.target.value,
                  )
                }
                className="h-12 w-full max-w-lg rounded-xl border border-black/10 bg-white px-4 outline-none transition focus:border-[#0071e3]"
              >
                {projects.length === 0 && (
                  <option value="">
                    No projects available
                  </option>
                )}

                {projects.map((project) => (
                  <option
                    key={project.id}
                    value={project.id}
                  >
                    {project.name}
                  </option>
                ))}
              </select>
            </div>

            {error && (
              <div className="mt-6 rounded-2xl bg-red-50 px-5 py-4 text-sm text-red-600">
                {error}
              </div>
            )}

            {canUpload() && selectedProjectId && (
              <section className="mt-8 rounded-[2rem] bg-white p-7 shadow-sm sm:p-8">
                <div>
                  <p className="text-sm font-medium text-[#86868b]">
                    New plan version
                  </p>

                  <h2 className="mt-2 text-2xl font-semibold tracking-tight">
                    Upload building plan
                  </h2>
                </div>

                <form
                  onSubmit={handleUpload}
                  className="mt-7 space-y-5"
                >
                  <div className="grid gap-5 lg:grid-cols-2">
                    <div>
                      <label
                        htmlFor="title"
                        className="mb-2 block text-sm font-medium"
                      >
                        Plan title
                      </label>

                      <input
                        id="title"
                        required
                        value={title}
                        onChange={(event) =>
                          setTitle(event.target.value)
                        }
                        className="h-12 w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-4 outline-none transition focus:border-[#0071e3] focus:bg-white"
                        placeholder="Ground Floor Plan"
                      />
                    </div>

                    <div>
                      <p className="mb-2 text-sm font-medium">
                        Plan file
                      </p>

                      <input
                        ref={fileInputRef}
                        id="plan-file"
                        type="file"
                        required
                        accept=".pdf,.png,.jpg,.jpeg"
                        onChange={(event) =>
                          setFile(
                            event.target.files?.[0] ||
                              null,
                          )
                        }
                        className="hidden"
                      />

                      <label
                        htmlFor="plan-file"
                        className="flex min-h-12 cursor-pointer items-center justify-between gap-4 rounded-xl border border-dashed border-black/20 bg-[#f5f5f7] px-4 py-3 transition hover:border-[#0071e3] hover:bg-blue-50/40"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-[#1d1d1f]">
                            {file
                              ? file.name
                              : "Choose a plan file"}
                          </p>

                          <p className="mt-1 text-xs text-[#86868b]">
                            PDF, PNG, JPG or JPEG up to
                            15 MB
                          </p>
                        </div>

                        <span className="shrink-0 rounded-full bg-white px-4 py-2 text-xs font-medium text-[#0071e3] shadow-sm">
                          Browse
                        </span>
                      </label>
                    </div>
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
                        setDescription(
                          event.target.value,
                        )
                      }
                      className="min-h-24 w-full resize-none rounded-xl border border-black/10 bg-[#f5f5f7] p-4 outline-none transition focus:border-[#0071e3] focus:bg-white"
                      placeholder="Add details about this plan"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-5 border-t border-black/5 pt-5">
                    <p className="text-xs text-[#86868b]">
                      Uploading the same plan title again
                      creates the next version automatically.
                    </p>

                    <button
                      type="submit"
                      disabled={uploading}
                      className="shrink-0 rounded-full bg-[#0071e3] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#0077ed] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {uploading
                        ? "Uploading..."
                        : "Upload plan"}
                    </button>
                  </div>
                </form>
              </section>
            )}

            <section className="mt-8">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight">
                  Project plans
                </h2>

                <p className="mt-1 text-sm text-[#6e6e73]">
                  {plans.length} plan version
                  {plans.length === 1 ? "" : "s"}
                </p>
              </div>

              {plansLoading ? (
                <p className="mt-8 text-sm text-[#6e6e73]">
                  Loading plans...
                </p>
              ) : plans.length === 0 ? (
                <div className="mt-6 rounded-[2rem] bg-white px-8 py-16 text-center shadow-sm">
                  <h3 className="text-xl font-semibold">
                    No building plans
                  </h3>

                  <p className="mt-2 text-sm text-[#6e6e73]">
                    Uploaded building plans will appear here.
                  </p>
                </div>
              ) : (
                <div className="mt-6 space-y-5">
                  {plans.map((plan) => {
                    const isActionOpen =
                      activeAction?.planId === plan.id;

                    const reviews =
                      planReviews[plan.id] || [];

                    const historyOpen =
                      expandedHistory[plan.id];

                    return (
                      <article
                        key={plan.id}
                        className="rounded-[2rem] bg-white p-6 shadow-sm sm:p-7"
                      >
                        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
                          <div>
                            <div className="flex flex-wrap items-center gap-3">
                              <h3 className="text-xl font-semibold">
                                {plan.title}
                              </h3>

                              <span className="rounded-full bg-[#f5f5f7] px-3 py-1 text-xs font-medium">
                                Version {plan.version}
                              </span>

                              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-[#0071e3]">
                                {getStatusLabel(
                                  plan.status,
                                )}
                              </span>
                            </div>

                            <p className="mt-3 text-sm text-[#6e6e73]">
                              {plan.description ||
                                "No description provided"}
                            </p>

                            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#86868b]">
                              <span>
                                {plan.original_file_name}
                              </span>

                              <span>
                                {plan.file_type.toUpperCase()}
                              </span>

                              <span>
                                {new Date(
                                  plan.created_at,
                                ).toLocaleDateString(
                                  "en-IN",
                                )}
                              </span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              handleDownload(plan)
                            }
                            className="w-fit rounded-full border border-black/10 px-5 py-2.5 text-sm font-medium transition hover:bg-[#f5f5f7]"
                          >
                            Download
                          </button>
                        </div>

                        {!isActionOpen && (
                          <div className="mt-6 flex flex-wrap gap-3">
                            {user.role === "architect" &&
                              (plan.status === "draft" ||
                                plan.status ===
                                  "revision_requested") && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    openAction({
                                      planId: plan.id,
                                      status: "submitted",
                                      title:
                                        "Submit plan for review",
                                      description:
                                        "The plan will be sent to the assigned civil engineer for review.",
                                      buttonLabel:
                                        "Confirm submission",
                                      noteRequired: false,
                                    })
                                  }
                                  className="rounded-full bg-[#1d1d1f] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-black"
                                >
                                  Submit for review
                                </button>
                              )}

                            {user.role ===
                              "civil_engineer" &&
                              plan.status === "submitted" && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openAction({
                                        planId: plan.id,
                                        status:
                                          "engineer_approved",
                                        title:
                                          "Approve plan",
                                        description:
                                          "Confirm that the submitted building plan has passed engineering review.",
                                        buttonLabel:
                                          "Confirm approval",
                                        noteRequired: false,
                                      })
                                    }
                                    className="rounded-full bg-[#0071e3] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#0077ed]"
                                  >
                                    Approve plan
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      openAction({
                                        planId: plan.id,
                                        status:
                                          "revision_requested",
                                        title:
                                          "Request revision",
                                        description:
                                          "Provide details about the changes required before the plan can be approved.",
                                        buttonLabel:
                                          "Request revision",
                                        noteRequired: true,
                                      })
                                    }
                                    className="rounded-full border border-black/10 px-5 py-2.5 text-sm font-medium transition hover:bg-[#f5f5f7]"
                                  >
                                    Request revision
                                  </button>
                                </>
                              )}

                            {user.role === "client" &&
                              plan.status ===
                                "engineer_approved" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    openAction({
                                      planId: plan.id,
                                      status:
                                        "client_approved",
                                      title:
                                        "Final plan approval",
                                      description:
                                        "Confirm final client approval for this building plan.",
                                      buttonLabel:
                                        "Approve final plan",
                                      noteRequired: false,
                                    })
                                  }
                                  className="rounded-full bg-[#0071e3] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#0077ed]"
                                >
                                  Final approval
                                </button>
                              )}
                          </div>
                        )}

                        {isActionOpen &&
                          activeAction && (
                            <div className="mt-6 rounded-[1.5rem] border border-black/5 bg-[#f5f5f7] p-5">
                              <h4 className="text-lg font-semibold">
                                {activeAction.title}
                              </h4>

                              <p className="mt-2 text-sm leading-6 text-[#6e6e73]">
                                {
                                  activeAction.description
                                }
                              </p>

                              <div className="mt-5">
                                <label
                                  htmlFor={`review-${plan.id}`}
                                  className="mb-2 block text-sm font-medium"
                                >
                                  {activeAction.noteRequired
                                    ? "Review note"
                                    : "Note"}
                                </label>

                                <textarea
                                  id={`review-${plan.id}`}
                                  value={reviewNote}
                                  onChange={(event) =>
                                    setReviewNote(
                                      event.target.value,
                                    )
                                  }
                                  className="min-h-24 w-full resize-none rounded-xl border border-black/10 bg-white p-4 outline-none transition focus:border-[#0071e3]"
                                  placeholder={
                                    activeAction.noteRequired
                                      ? "Enter the required changes"
                                      : "Add an optional note"
                                  }
                                />
                              </div>

                              <div className="mt-5 flex flex-wrap gap-3">
                                <button
                                  type="button"
                                  onClick={confirmAction}
                                  disabled={updating}
                                  className="rounded-full bg-[#0071e3] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#0077ed] disabled:opacity-60"
                                >
                                  {updating
                                    ? "Updating..."
                                    : activeAction.buttonLabel}
                                </button>

                                <button
                                  type="button"
                                  onClick={closeAction}
                                  disabled={updating}
                                  className="rounded-full border border-black/10 bg-white px-5 py-2.5 text-sm font-medium transition hover:bg-black/[0.03]"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          )}

                        <div className="mt-7 border-t border-black/5 pt-6">
                          <button
                            type="button"
                            onClick={() =>
                              handleHistoryToggle(
                                plan.id,
                              )
                            }
                            className="flex w-full items-center justify-between text-left"
                          >
                            <div>
                              <p className="font-medium">
                                Approval History
                              </p>

                              <p className="mt-1 text-sm text-[#86868b]">
                                View submissions, reviews
                                and approvals
                              </p>
                            </div>

                            <span className="text-sm font-medium text-[#0071e3]">
                              {historyOpen
                                ? "Hide history"
                                : "View history"}
                            </span>
                          </button>

                          {historyOpen && (
                            <div className="mt-6">
                              {historyLoading ===
                              plan.id ? (
                                <p className="text-sm text-[#86868b]">
                                  Loading approval history...
                                </p>
                              ) : reviews.length === 0 ? (
                                <div className="rounded-2xl bg-[#f5f5f7] p-5">
                                  <p className="text-sm font-medium text-[#424245]">
                                    No approval history recorded
                                  </p>

                                  <p className="mt-1 text-xs leading-5 text-[#86868b]">
                                    Actions completed before
                                    approval history was enabled
                                    are not available.
                                  </p>
                                </div>
                              ) : (
                                <div className="relative space-y-0">
                                  {reviews.map(
                                    (review, index) => (
                                      <div
                                        key={review.id}
                                        className="relative flex gap-4 pb-7 last:pb-0"
                                      >
                                        {index <
                                          reviews.length -
                                            1 && (
                                          <div className="absolute left-[7px] top-5 h-full w-px bg-black/10" />
                                        )}

                                        <div className="relative mt-1 h-[15px] w-[15px] shrink-0 rounded-full border-4 border-white bg-[#0071e3] shadow-sm" />

                                        <div className="min-w-0 flex-1">
                                          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                                            <div>
                                              <p className="font-semibold text-[#1d1d1f]">
                                                {
                                                  review.reviewer_name
                                                }
                                              </p>

                                              <p className="mt-1 text-sm text-[#86868b]">
                                                {getRoleLabel(
                                                  review.reviewer_role,
                                                )}
                                              </p>
                                            </div>

                                            <p className="text-xs text-[#86868b]">
                                              {formatDateTime(
                                                review.created_at,
                                              )}
                                            </p>
                                          </div>

                                          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                                            <span className="rounded-full bg-[#f5f5f7] px-3 py-1 text-[#6e6e73]">
                                              {getStatusLabel(
                                                review.previous_status,
                                              )}
                                            </span>

                                            <span className="text-[#86868b]">
                                              →
                                            </span>

                                            <span className="rounded-full bg-blue-50 px-3 py-1 font-medium text-[#0071e3]">
                                              {getStatusLabel(
                                                review.new_status,
                                              )}
                                            </span>
                                          </div>

                                          {review.review_note && (
                                            <div className="mt-3 rounded-xl bg-[#f5f5f7] px-4 py-3">
                                              <p className="text-sm leading-6 text-[#424245]">
                                                {
                                                  review.review_note
                                                }
                                              </p>
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    ),
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}