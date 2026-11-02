
"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight, BriefcaseBusiness, CheckCircle2, ExternalLink,
  ImageIcon, Pencil, Plus, RefreshCw, Star, Trash2, X,
} from "lucide-react";
import Sidebar from "@/components/dashboard/sidebar";
import Topbar from "@/components/dashboard/topbar";
import { getProjects } from "@/lib/api";
import { clearSession, getAccessToken, getStoredUser } from "@/lib/auth-storage";
import type { User } from "@/types/auth";
import type { Project } from "@/types/project";
import "../dashboard.css";
import "../remaining.css";

type PortfolioItem = {
  id: string;
  user_id: string;
  project_id: string | null;
  title: string;
  description: string | null;
  image_url: string | null;
  project_url: string | null;
  created_at: string;
  updated_at: string;
};

type Review = {
  id: string;
  project_id: string;
  reviewer_id: string;
  reviewed_user_id: string;
  rating: number;
  review_text: string | null;
  created_at: string;
  updated_at: string;
};

type PortfolioForm = {
  title: string;
  description: string;
  project_id: string;
  image_url: string;
  project_url: string;
};

const emptyForm: PortfolioForm = {
  title: "", description: "", project_id: "", image_url: "", project_url: "",
};

const professionalRoles = ["architect", "civil_engineer", "contractor"];

function errorMessage(value: unknown): string {
  if (value instanceof Error) return value.message;
  return "Request failed.";
}

async function request<T>(
  path: string,
  token: string,
  options: RequestInit = {},
): Promise<T> {
  const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");
  if (!base) throw new Error("NEXT_PUBLIC_API_URL is not configured.");

  const response = await fetch(`${base}${path}`, {
    ...options,
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (response.status === 204) return undefined as T;

  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    if (data && typeof data === "object" && "detail" in data) {
      const detail = data.detail;
      if (typeof detail === "string") throw new Error(detail);
      if (Array.isArray(detail)) {
        throw new Error(detail.map((entry: { msg?: string }) =>
          entry.msg ?? "Invalid data",
        ).join("; "));
      }
    }
    throw new Error(`Request failed (${response.status})`);
  }
  return data as T;
}

export default function PortfolioPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [items, setItems] = useState<PortfolioItem[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [selectedProfessional, setSelectedProfessional] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<PortfolioForm>({ ...emptyForm });
  const [reviewProject, setReviewProject] = useState("");
  const [rating, setRating] = useState("5");
  const [reviewText, setReviewText] = useState("");
  const [reviewModal, setReviewModal] = useState(false);

  const isProfessional = !!user && professionalRoles.includes(user.role);

  const professionals = useMemo(() => {
    const map = new Map<string, string>();
    for (const project of projects) {
      if (project.architect_id) map.set(project.architect_id, "Architect");
      if (project.civil_engineer_id) map.set(project.civil_engineer_id, "Civil Engineer");
      if (project.contractor_id) map.set(project.contractor_id, "Contractor");
    }
    if (isProfessional && user) {
      map.set(user.id, user.role.replaceAll("_", " "));
    }
    return [...map].map(([id, role]) => ({ id, role }));
  }, [projects, user, isProfessional]);

  const projectsForProfessional = useMemo(() =>
    projects.filter((project) =>
      [project.architect_id, project.civil_engineer_id, project.contractor_id]
        .includes(selectedProfessional),
    ), [projects, selectedProfessional]);

  const eligibleReviews = useMemo(() =>
    projectsForProfessional.filter((project) =>
      user?.role === "client" &&
      project.client_id === user.id &&
      !reviews.some((review) =>
        review.project_id === project.id &&
        review.reviewer_id === user.id &&
        review.reviewed_user_id === selectedProfessional,
      ),
    ), [projectsForProfessional, reviews, selectedProfessional, user]);

  const loadProfessional = useCallback(async (id: string, token: string) => {
    if (!id) return { portfolio: [] as PortfolioItem[], reviews: [] as Review[] };
    const [portfolio, reviewData] = await Promise.all([
      request<PortfolioItem[]>(`/portfolios/professional/${id}`, token),
      request<Review[]>(`/reviews/professional/${id}`, token),
    ]);
    return { portfolio, reviews: reviewData };
  }, []);

  useEffect(() => {
    let active = true;

    async function initialize() {
      const token = getAccessToken();
      const stored = getStoredUser();
      if (!token || !stored) {
        clearSession();
        router.replace("/login");
        return;
      }
      if (stored.role === "worker") {
        router.replace("/worker");
        return;
      }
      setUser(stored);
      try {
        const projectData = await getProjects(token);
        if (!active) return;
        setProjects(projectData);
        const candidates = new Set<string>();
        projectData.forEach((project) => {
          if (project.architect_id) candidates.add(project.architect_id);
          if (project.civil_engineer_id) candidates.add(project.civil_engineer_id);
          if (project.contractor_id) candidates.add(project.contractor_id);
        });
        const initialId = professionalRoles.includes(stored.role)
          ? stored.id : [...candidates][0] ?? "";
        setSelectedProfessional(initialId);
        if (initialId) {
          const records = await loadProfessional(initialId, token);
          if (!active) return;
          setItems(records.portfolio);
          setReviews(records.reviews);
        }
      } catch (reason) {
        if (active) setError(errorMessage(reason));
      } finally {
        if (active) setLoading(false);
      }
    }
    void initialize();
    return () => { active = false; };
  }, [router, loadProfessional]);

  async function selectProfessional(id: string) {
    setSelectedProfessional(id);
    setItems([]);
    setReviews([]);
    setError("");
    setNotice("");
    const token = getAccessToken();
    if (!token || !id) return;
    setLoading(true);
    try {
      const records = await loadProfessional(id, token);
      setItems(records.portfolio);
      setReviews(records.reviews);
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setLoading(false);
    }
  }

  async function refresh() {
    const token = getAccessToken();
    if (!token || !selectedProfessional) return;
    setLoading(true);
    try {
      const records = await loadProfessional(selectedProfessional, token);
      setItems(records.portfolio);
      setReviews(records.reviews);
      setError("");
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setLoading(false);
    }
  }

  function openCreate() {
    setEditing(null);
    setForm({ ...emptyForm });
    setError("");
    setModal(true);
  }

  function openEdit(item: PortfolioItem) {
    setEditing(item.id);
    setForm({
      title: item.title,
      description: item.description ?? "",
      project_id: item.project_id ?? "",
      image_url: item.image_url ?? "",
      project_url: item.project_url ?? "",
    });
    setError("");
    setModal(true);
  }

  async function savePortfolio(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = getAccessToken();
    if (!token || !isProfessional) return;
    setBusy(true);
    setError("");
    try {
      await request(
        editing ? `/portfolios/${editing}` : "/portfolios",
        token,
        {
          method: editing ? "PATCH" : "POST",
          body: JSON.stringify({
            title: form.title.trim(),
            description: form.description.trim() || null,
            project_id: form.project_id || null,
            image_url: form.image_url.trim() || null,
            project_url: form.project_url.trim() || null,
          }),
        },
      );
      setModal(false);
      await refresh();
      setNotice(editing ? "Portfolio item updated." : "Portfolio item created.");
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setBusy(false);
    }
  }

  async function deletePortfolio(item: PortfolioItem) {
    if (!window.confirm(`Delete "${item.title}"?`)) return;
    const token = getAccessToken();
    if (!token) return;
    setBusy(true);
    setError("");
    try {
      await request<void>(`/portfolios/${item.id}`, token, { method: "DELETE" });
      await refresh();
      setNotice("Portfolio item deleted.");
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setBusy(false);
    }
  }

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = getAccessToken();
    if (!token || user?.role !== "client" || !reviewProject) return;
    setBusy(true);
    setError("");
    try {
      await request("/reviews", token, {
        method: "POST",
        body: JSON.stringify({
          project_id: reviewProject,
          reviewed_user_id: selectedProfessional,
          rating: Number(rating),
          review_text: reviewText.trim() || null,
        }),
      });
      setReviewModal(false);
      await refresh();
      setNotice("Review submitted.");
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setBusy(false);
    }
  }

  const owner = user?.id === selectedProfessional;
  const averageRating = reviews.length
    ? (reviews.reduce((sum, item) => sum + item.rating, 0) / reviews.length).toFixed(1)
    : "—";

  if (!user) return null;

  return (
    <div className="rm-screen">
      <Sidebar role={user.role} />
      <div className="rm-main">
        <Topbar user={user} />
        <main className="rm-content">
          <header className="rm-heading">
            <div>
              <p className="rm-eyebrow">PROFESSIONAL WORKSPACE</p>
              <h1>Professional portfolios.</h1>
              <p>Explore completed work and reviews from your project team.</p>
            </div>
            <div className="rm-actions">
              <button className="rm-button rm-outline" type="button"
                disabled={loading || busy} onClick={() => void refresh()}>
                <RefreshCw size={16} /> Refresh
              </button>
              {isProfessional && owner && (
                <button className="rm-button rm-primary" type="button" onClick={openCreate}>
                  <Plus size={16} /> Add work
                </button>
              )}
            </div>
          </header>

          {error && <div className="rm-alert" role="alert">{error}
            <button type="button" onClick={() => setError("")}><X size={16} /></button>
          </div>}
          {notice && <div className="rm-notice" role="status">
            <CheckCircle2 size={16} /> {notice}
          </div>}

          <section className="rm-panel rm-selector">
            <label htmlFor="rm-professional">PROFESSIONAL</label>
            <select id="rm-professional" value={selectedProfessional}
              onChange={(event) => void selectProfessional(event.target.value)}>
              {professionals.length === 0 && <option value="">No assigned professionals</option>}
              {professionals.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.id === user.id ? "My portfolio" : person.role}
                  {" · "}{person.id.slice(0, 8)}
                </option>
              ))}
            </select>
            {selectedProfessional && (
              <span className="rm-muted">
                {professionals.find((person) => person.id === selectedProfessional)?.role}
              </span>
            )}
          </section>

          <div className="rm-stats">
            <article><span>Portfolio projects</span><strong>{items.length}</strong>
              <small>Published work samples</small></article>
            <article><span>Client reviews</span><strong>{reviews.length}</strong>
              <small>Reviews on accessible projects</small></article>
            <article className="rm-dark"><span>Average rating</span>
              <strong>{averageRating}{reviews.length ? " / 5" : ""}</strong>
              <small>From recorded client feedback</small></article>
          </div>

          <section className="rm-panel">
            <div className="rm-section-head">
              <div><p className="rm-eyebrow">SELECTED WORK</p><h2>Portfolio items</h2></div>
              <BriefcaseBusiness size={22} />
            </div>
            {loading ? <div className="rm-empty">Loading portfolio...</div> :
              !selectedProfessional ? <div className="rm-empty">No professional selected.</div> :
              items.length === 0 ? <div className="rm-empty">No portfolio items yet.</div> :
              <div className="rm-grid">
                {items.map((item) => (
                  <article className="rm-work-card" key={item.id}>
                    <div className="rm-work-cover">
                      <ImageIcon size={30} />
                      {item.image_url && (
                        <a href={item.image_url} target="_blank" rel="noopener noreferrer">
                          View image <ExternalLink size={13} />
                        </a>
                      )}
                    </div>
                    <div className="rm-work-body">
                      <h3>{item.title}</h3>
                      <p>{item.description || "No description provided."}</p>
                      {item.project_id && (
                        <span className="rm-muted">
                          {projects.find((project) => project.id === item.project_id)?.name
                            ?? "Linked project"}
                        </span>
                      )}
                      <div className="rm-card-actions">
                        {item.project_url && (
                          <a href={item.project_url} target="_blank" rel="noopener noreferrer">
                            Project link <ArrowUpRight size={14} />
                          </a>
                        )}
                        {(item.user_id === user.id || user.role === "admin") && (
                          <>
                            <button type="button" disabled={busy} onClick={() => openEdit(item)}>
                              <Pencil size={14} /> Edit
                            </button>
                            <button type="button" className="rm-danger" disabled={busy}
                              onClick={() => void deletePortfolio(item)}>
                              <Trash2 size={14} /> Delete
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>}
          </section>

          <section className="rm-panel">
            <div className="rm-section-head">
              <div><p className="rm-eyebrow">CLIENT FEEDBACK</p><h2>Professional reviews</h2></div>
              {eligibleReviews.length > 0 && (
                <button type="button" className="rm-button rm-primary" onClick={() => {
                  setReviewProject(eligibleReviews[0].id);
                  setRating("5");
                  setReviewText("");
                  setError("");
                  setReviewModal(true);
                }}>
                  <Star size={15} /> Write review
                </button>
              )}
            </div>
            {reviews.length === 0 ? <div className="rm-empty">No reviews recorded.</div> :
              <div className="rm-reviews">
                {reviews.map((review) => (
                  <article key={review.id}>
                    <strong><Star size={16} /> {review.rating} / 5</strong>
                    <p>{review.review_text || "Rating submitted without a written review."}</p>
                    <small>{projects.find((p) => p.id === review.project_id)?.name
                      ?? "Project review"}</small>
                  </article>
                ))}
              </div>}
          </section>

          <Link href="/dashboard/projects" className="rm-back">
            View construction projects <ArrowUpRight size={15} />
          </Link>
        </main>
      </div>

      {modal && (
        <div className="rm-overlay">
          <section className="rm-modal" role="dialog" aria-modal="true"
            aria-labelledby="rm-portfolio-title">
            <div className="rm-modal-head">
              <h2 id="rm-portfolio-title">{editing ? "Edit work" : "Add portfolio work"}</h2>
              <button type="button" disabled={busy} onClick={() => setModal(false)}
                aria-label="Close"><X size={19} /></button>
            </div>
            <form className="rm-form" onSubmit={savePortfolio}>
              <label>Title<input required minLength={2} maxLength={200}
                value={form.title} onChange={(event) =>
                  setForm({ ...form, title: event.target.value })} /></label>
              <label>Description<textarea rows={4} value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
              <label>Linked project
                <select value={form.project_id}
                  onChange={(event) => setForm({ ...form, project_id: event.target.value })}>
                  <option value="">Independent work</option>
                  {projects.filter((project) =>
                    [project.architect_id, project.civil_engineer_id, project.contractor_id]
                      .includes(user.id),
                  ).map((project) =>
                    <option key={project.id} value={project.id}>{project.name}</option>)}
                </select>
              </label>
              <label>Image URL (optional)<input type="url" maxLength={500}
                value={form.image_url} onChange={(event) =>
                  setForm({ ...form, image_url: event.target.value })} /></label>
              <label>Project URL (optional)<input type="url" maxLength={500}
                value={form.project_url} onChange={(event) =>
                  setForm({ ...form, project_url: event.target.value })} /></label>
              {error && <p className="rm-form-error">{error}</p>}
              <div className="rm-form-actions">
                <button type="button" className="rm-button rm-outline" disabled={busy}
                  onClick={() => setModal(false)}>Cancel</button>
                <button type="submit" className="rm-button rm-primary" disabled={busy}>
                  {busy ? "Saving..." : "Save portfolio"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {reviewModal && (
        <div className="rm-overlay">
          <section className="rm-modal" role="dialog" aria-modal="true"
            aria-labelledby="rm-review-title">
            <div className="rm-modal-head">
              <h2 id="rm-review-title">Review professional</h2>
              <button type="button" disabled={busy} onClick={() => setReviewModal(false)}
                aria-label="Close"><X size={19} /></button>
            </div>
            <form className="rm-form" onSubmit={submitReview}>
              <label>Project<select required value={reviewProject}
                onChange={(event) => setReviewProject(event.target.value)}>
                {eligibleReviews.map((project) =>
                  <option key={project.id} value={project.id}>{project.name}</option>)}
              </select></label>
              <label>Rating<select value={rating}
                onChange={(event) => setRating(event.target.value)}>
                {[5, 4, 3, 2, 1].map((value) =>
                  <option key={value} value={value}>{value} / 5</option>)}
              </select></label>
              <label>Feedback<textarea rows={4} maxLength={2000} value={reviewText}
                onChange={(event) => setReviewText(event.target.value)} /></label>
              {error && <p className="rm-form-error">{error}</p>}
              <div className="rm-form-actions">
                <button type="button" className="rm-button rm-outline"
                  onClick={() => setReviewModal(false)} disabled={busy}>Cancel</button>
                <button type="submit" className="rm-button rm-primary" disabled={busy}>
                  {busy ? "Submitting..." : "Submit review"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
