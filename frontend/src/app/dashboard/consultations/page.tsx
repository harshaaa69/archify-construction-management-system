
"use client";

import {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  CheckCheck,
  ClipboardList,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Send,
  X,
} from "lucide-react";

import Sidebar from "@/components/dashboard/sidebar";
import Topbar from "@/components/dashboard/topbar";
import { getProjects, getUsers } from "@/lib/api";
import {
  clearSession,
  getAccessToken,
  getStoredUser,
} from "@/lib/auth-storage";
import type { User } from "@/types/auth";
import type { Project } from "@/types/project";

import "../dashboard.css";
import "./consultations.css";

type Priority = "low" | "medium" | "high" | "urgent";
type ConsultationStatus =
  | "open"
  | "in_progress"
  | "resolved"
  | "closed";
type Tab = "consultations" | "messages";

type Consultation = {
  id: string;
  project_id: string;
  created_by: string;
  assigned_to: string | null;
  subject: string;
  description: string;
  priority: Priority;
  status: ConsultationStatus;
  response: string | null;
  responded_by: string | null;
  responded_at: string | null;
  created_at: string;
  updated_at: string;
};

type ProjectMessage = {
  id: string;
  project_id: string;
  sender_id: string;
  recipient_id: string;
  content: string;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
};

type ConsultationForm = {
  subject: string;
  description: string;
  priority: Priority;
  assigned_to: string;
};

const emptyForm: ConsultationForm = {
  subject: "",
  description: "",
  priority: "medium",
  assigned_to: "",
};

function readable(value: string) {
  return value
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function displayDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
}

function getErrorMessage(data: unknown, fallback: string) {
  if (!data || typeof data !== "object" || !("detail" in data)) {
    return fallback;
  }

  const detail = data.detail;

  if (typeof detail === "string") return detail;

  if (Array.isArray(detail)) {
    return detail
      .map((item: unknown) => {
        if (
          item &&
          typeof item === "object" &&
          "msg" in item &&
          typeof item.msg === "string"
        ) {
          return item.msg;
        }
        return "Invalid request data";
      })
      .join("; ");
  }

  return fallback;
}

async function api<T>(
  endpoint: string,
  token: string,
  options: RequestInit = {},
): Promise<T> {
  const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");

  if (!base) {
    throw new Error("NEXT_PUBLIC_API_URL is not configured.");
  }

  let response: Response;

  try {
    response = await fetch(`${base}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    });
  } catch {
    throw new Error("Cannot connect to FastAPI. Check the backend server.");
  }

  if (response.status === 204) return undefined as T;

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      getErrorMessage(data, `Request failed (${response.status})`),
    );
  }

  return data as T;
}

export default function ConsultationsPage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [projectId, setProjectId] = useState("");

  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [messages, setMessages] = useState<ProjectMessage[]>([]);

  const [tab, setTab] = useState<Tab>("consultations");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");

  const [consultationModal, setConsultationModal] = useState(false);
  const [editingConsultation, setEditingConsultation] = useState<
    string | null
  >(null);
  const [form, setForm] = useState<ConsultationForm>(emptyForm);

  const [responseModal, setResponseModal] = useState(false);
  const [responseConsultation, setResponseConsultation] =
    useState<Consultation | null>(null);
  const [responseText, setResponseText] = useState("");

  const [recipientId, setRecipientId] = useState("");
  const [messageText, setMessageText] = useState("");

  const selectedProject = projects.find(
    (project) => project.id === projectId,
  );

  const canCreate =
    user !== null &&
    user.role !== "worker";

  const canRespond =
    user !== null &&
    ["architect", "civil_engineer", "contractor", "admin"].includes(
      user.role,
    );

  const canManageStatus =
    user?.role === "civil_engineer" || user?.role === "admin";

  const participants = useMemo(() => {
    if (!selectedProject || !user) return [];

    const entries = [
      { id: selectedProject.client_id, role: "Client" },
      { id: selectedProject.architect_id, role: "Architect" },
      { id: selectedProject.civil_engineer_id, role: "Civil Engineer" },
      { id: selectedProject.contractor_id, role: "Contractor" },
    ];

    const seen = new Set<string>();

    return entries
      .filter(
        (entry): entry is { id: string; role: string } =>
          Boolean(entry.id) && entry.id !== user.id,
      )
      .filter((entry) => {
        if (seen.has(entry.id)) return false;
        seen.add(entry.id);
        return true;
      })
      .map((entry) => ({
        ...entry,
        name:
          users.find((item) => item.id === entry.id)?.full_name ??
          entry.role,
      }));
  }, [selectedProject, user, users]);

  const loadRecords = useCallback(
    async (id: string, token: string) => {
      const [consultationData, messageData] = await Promise.all([
        api<Consultation[]>(
          `/projects/${id}/consultations`,
          token,
        ),
        api<ProjectMessage[]>(
          `/projects/${id}/messages`,
          token,
        ),
      ]);

      return { consultationData, messageData };
    },
    [],
  );

  useEffect(() => {
    let active = true;

    async function initialize() {
      const token = getAccessToken();
      const storedUser = getStoredUser();

      if (!token || !storedUser) {
        clearSession();
        router.replace("/login");
        return;
      }

      if (storedUser.role === "worker") {
        router.replace("/worker");
        return;
      }

      setUser(storedUser);

      try {
        const projectData = await getProjects(token);
        if (!active) return;

        setProjects(projectData);

        try {
          const userData = await getUsers(token);
          if (active) setUsers(userData);
        } catch {
          if (active) setUsers([]);
        }

        if (!active) return;

        const firstProject = projectData[0]?.id ?? "";
        setProjectId(firstProject);

        if (firstProject) {
          const data = await loadRecords(firstProject, token);
          if (!active) return;

          setConsultations(data.consultationData);
          setMessages(data.messageData);
        }
      } catch (reason) {
        if (active) {
          setError(
            reason instanceof Error
              ? reason.message
              : "Unable to load project information",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void initialize();

    return () => {
      active = false;
    };
  }, [router, loadRecords]);

  async function refresh(id = projectId) {
    const token = getAccessToken();
    if (!token || !id) return;

    const data = await loadRecords(id, token);

    if (id !== projectId) return;

    setConsultations(data.consultationData);
    setMessages(data.messageData);
  }

  async function selectProject(id: string) {
    const token = getAccessToken();

    setProjectId(id);
    setConsultations([]);
    setMessages([]);
    setRecipientId("");
    setError("");
    setSuccess("");

    if (!id || !token) return;

    setLoading(true);

    try {
      const data = await loadRecords(id, token);
      setConsultations(data.consultationData);
      setMessages(data.messageData);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to load project records",
      );
    } finally {
      setLoading(false);
    }
  }

  function getUserName(id: string | null) {
    if (!id) return "Unassigned";
    if (id === user?.id) return "You";

    const participant = participants.find((item) => item.id === id);
    if (participant) return participant.name;

    return users.find((item) => item.id === id)?.full_name ??
      `User ${id.slice(0, 8)}`;
  }

  function openCreateConsultation() {
    setEditingConsultation(null);
    setForm({ ...emptyForm });
    setError("");
    setConsultationModal(true);
  }

  function openEditConsultation(item: Consultation) {
    setEditingConsultation(item.id);
    setForm({
      subject: item.subject,
      description: item.description,
      priority: item.priority,
      assigned_to: item.assigned_to ?? "",
    });
    setError("");
    setConsultationModal(true);
  }

  async function saveConsultation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const token = getAccessToken();
    if (!token || !projectId || !canCreate) return;

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      await api(
        editingConsultation
          ? `/projects/${projectId}/consultations/${editingConsultation}`
          : `/projects/${projectId}/consultations`,
        token,
        {
          method: editingConsultation ? "PATCH" : "POST",
          body: JSON.stringify({
            subject: form.subject.trim(),
            description: form.description.trim(),
            priority: form.priority,
            assigned_to: form.assigned_to || null,
          }),
        },
      );

      await refresh();
      setConsultationModal(false);
      setSuccess(
        editingConsultation
          ? "Consultation updated."
          : "Consultation submitted.",
      );
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to save consultation",
      );
    } finally {
      setBusy(false);
    }
  }

  function openResponse(item: Consultation) {
    setResponseConsultation(item);
    setResponseText(item.response ?? "");
    setError("");
    setResponseModal(true);
  }

  async function submitResponse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const token = getAccessToken();
    if (!token || !projectId || !responseConsultation) return;

    setBusy(true);
    setError("");

    try {
      await api(
        `/projects/${projectId}/consultations/${responseConsultation.id}/respond`,
        token,
        {
          method: "POST",
          body: JSON.stringify({
            response: responseText.trim(),
          }),
        },
      );

      await refresh();
      setResponseModal(false);
      setSuccess("Consultation response submitted.");
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to submit response",
      );
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(
    item: Consultation,
    status: ConsultationStatus,
  ) {
    const token = getAccessToken();
    if (!token || !projectId || !canManageStatus) return;

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      await api(
        `/projects/${projectId}/consultations/${item.id}`,
        token,
        {
          method: "PATCH",
          body: JSON.stringify({ status }),
        },
      );

      await refresh();
      setSuccess("Consultation status updated.");
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to update status",
      );
    } finally {
      setBusy(false);
    }
  }

  async function closeConsultation(item: Consultation) {
    const token = getAccessToken();
    if (!token || !projectId) return;

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      await api(
        `/projects/${projectId}/consultations/${item.id}/close`,
        token,
        { method: "PATCH" },
      );

      await refresh();
      setSuccess("Consultation closed.");
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to close consultation",
      );
    } finally {
      setBusy(false);
    }
  }

  async function markConversationRead(id: string) {
    const token = getAccessToken();
    if (!token || !projectId) return;

    try {
      await api(
        `/projects/${projectId}/messages/conversation/${id}/read`,
        token,
        { method: "PATCH" },
      );

      await refresh();
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to mark messages as read",
      );
    }
  }

  function selectRecipient(id: string) {
    setRecipientId(id);
    setError("");
    if (id) void markConversationRead(id);
  }

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const token = getAccessToken();
    if (!token || !projectId || !recipientId) return;

    const content = messageText.trim();
    if (!content) return;

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      await api(`/projects/${projectId}/messages`, token, {
        method: "POST",
        body: JSON.stringify({
          recipient_id: recipientId,
          content,
        }),
      });

      setMessageText("");
      await refresh();
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to send message",
      );
    } finally {
      setBusy(false);
    }
  }

  const filteredConsultations = useMemo(() => {
    const query = search.trim().toLowerCase();

    return [...consultations]
      .filter(
        (item) =>
          item.subject.toLowerCase().includes(query) ||
          item.description.toLowerCase().includes(query),
      )
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }, [consultations, search]);

  const conversation = useMemo(() => {
    if (!user || !recipientId) return [];

    return messages
      .filter(
        (message) =>
          (message.sender_id === user.id &&
            message.recipient_id === recipientId) ||
          (message.sender_id === recipientId &&
            message.recipient_id === user.id),
      )
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
  }, [messages, recipientId, user]);

  const unreadCount = messages.filter(
    (message) =>
      message.recipient_id === user?.id && !message.is_read,
  ).length;

  const openCount = consultations.filter(
    (item) =>
      item.status === "open" || item.status === "in_progress",
  ).length;

  const resolvedCount = consultations.filter(
    (item) => item.status === "resolved",
  ).length;

  if (!user) return null;

  return (
    <div className="co-screen">
      <Sidebar role={user.role} />

      <div className="co-main">
        <Topbar user={user} />

        <main className="co-content">
          <header className="co-heading">
            <div>
              <p className="co-eyebrow">
                PROJECT OPERATIONS / COMMUNICATION
              </p>
              <h1>Consultations & messages.</h1>
              <p>
                Coordinate project discussions and communicate
                with your construction team.
              </p>
            </div>

            <button
              type="button"
              className="co-button co-secondary"
              disabled={!projectId || busy || loading}
              onClick={() => {
                setError("");
                void refresh().catch((reason) =>
                  setError(
                    reason instanceof Error
                      ? reason.message
                      : "Unable to refresh",
                  ),
                );
              }}
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </header>

          <section className="co-project-selector">
            <div>
              <label htmlFor="co-project">CURRENT PROJECT</label>
              <select
                id="co-project"
                value={projectId}
                onChange={(event) =>
                  void selectProject(event.target.value)
                }
              >
                {projects.length === 0 && (
                  <option value="">No projects available</option>
                )}
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </div>

            {projectId && (
              <Link href={`/dashboard/projects/${projectId}`}>
                Project details <ArrowUpRight size={15} />
              </Link>
            )}
          </section>

          {error && (
            <div className="co-alert co-error" role="alert">
              <AlertCircle size={17} />
              <span>{error}</span>
              <button
                type="button"
                aria-label="Dismiss error"
                onClick={() => setError("")}
              >
                <X size={17} />
              </button>
            </div>
          )}

          {success && (
            <div className="co-alert co-success" role="status">
              <Check size={17} />
              <span>{success}</span>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => setSuccess("")}
              >
                <X size={17} />
              </button>
            </div>
          )}

          {loading ? (
            <div className="co-empty">Loading communication records...</div>
          ) : !projectId ? (
            <div className="co-empty">No accessible projects found.</div>
          ) : (
            <>
              <div className="co-stats">
                <div className="co-stat">
                  <span>Total consultations</span>
                  <strong>{consultations.length}</strong>
                  <small>Project consultation requests</small>
                </div>
                <div className="co-stat">
                  <span>Open requests</span>
                  <strong>{openCount}</strong>
                  <small>Open and in progress</small>
                </div>
                <div className="co-stat">
                  <span>Resolved requests</span>
                  <strong>{resolvedCount}</strong>
                  <small>Awaiting closure</small>
                </div>
                <div className="co-stat co-stat-dark">
                  <span>Unread messages</span>
                  <strong>{unreadCount}</strong>
                  <small>Messages requiring attention</small>
                </div>
              </div>

              <section className="co-panel">
                <nav className="co-tabs" aria-label="Communication sections">
                  <button
                    type="button"
                    className={tab === "consultations" ? "active" : ""}
                    onClick={() => setTab("consultations")}
                  >
                    <ClipboardList size={17} />
                    Consultations
                  </button>
                  <button
                    type="button"
                    className={tab === "messages" ? "active" : ""}
                    onClick={() => setTab("messages")}
                  >
                    <MessageSquare size={17} />
                    Messages
                    {unreadCount > 0 && (
                      <span className="co-count">{unreadCount}</span>
                    )}
                  </button>
                </nav>

                {tab === "consultations" ? (
                  <>
                    <div className="co-toolbar">
                      <div className="co-search">
                        <Search size={17} />
                        <input
                          aria-label="Search consultations"
                          placeholder="Search consultations"
                          value={search}
                          onChange={(event) =>
                            setSearch(event.target.value)
                          }
                        />
                      </div>

                      {canCreate && (
                        <button
                          type="button"
                          className="co-button co-primary"
                          onClick={openCreateConsultation}
                        >
                          <Plus size={17} />
                          New consultation
                        </button>
                      )}
                    </div>

                    {filteredConsultations.length === 0 ? (
                      <div className="co-empty">
                        {consultations.length
                          ? "No consultations match your search."
                          : "No consultations yet. Create a request to start."}
                      </div>
                    ) : (
                      <div className="co-consultation-list">
                        {filteredConsultations.map((item) => {
                          const mayEdit =
                            canManageStatus ||
                            item.created_by === user.id;

                          const mayRespond =
                            canRespond &&
                            item.status !== "closed" &&
                            (!item.assigned_to ||
                              item.assigned_to === user.id ||
                              user.role === "admin");

                          const mayClose =
                            item.status === "resolved" &&
                            (item.created_by === user.id ||
                              user.role === "admin");

                          return (
                            <article
                              className="co-consultation"
                              key={item.id}
                            >
                              <div className="co-consultation-top">
                                <div>
                                  <div className="co-chips">
                                    <span
                                      className={`co-chip co-priority-${item.priority}`}
                                    >
                                      {readable(item.priority)}
                                    </span>
                                    <span
                                      className={`co-chip co-status-${item.status}`}
                                    >
                                      {readable(item.status)}
                                    </span>
                                  </div>
                                  <h3>{item.subject}</h3>
                                  <p>{item.description}</p>
                                </div>
                              </div>

                              <div className="co-consultation-meta">
                                <span>
                                  Raised by {getUserName(item.created_by)}
                                </span>
                                <span>
                                  Assigned to {getUserName(item.assigned_to)}
                                </span>
                                <span>
                                  {displayDate(item.created_at)}
                                </span>
                              </div>

                              {item.response && (
                                <div className="co-response">
                                  <strong>Response</strong>
                                  <p>{item.response}</p>
                                  <small>
                                    {getUserName(item.responded_by)}
                                    {item.responded_at
                                      ? ` · ${displayDate(item.responded_at)}`
                                      : ""}
                                  </small>
                                </div>
                              )}

                              <div className="co-card-actions">
                                {mayEdit && item.status !== "closed" && (
                                  <button
                                    type="button"
                                    className="co-text-button"
                                    disabled={busy}
                                    onClick={() =>
                                      openEditConsultation(item)
                                    }
                                  >
                                    Edit request
                                  </button>
                                )}

                                {mayRespond && (
                                  <button
                                    type="button"
                                    className="co-text-button"
                                    disabled={busy}
                                    onClick={() => openResponse(item)}
                                  >
                                    Respond
                                  </button>
                                )}

                                {canManageStatus &&
                                  item.status === "open" && (
                                    <button
                                      type="button"
                                      className="co-text-button"
                                      disabled={busy}
                                      onClick={() =>
                                        void changeStatus(
                                          item,
                                          "in_progress",
                                        )
                                      }
                                    >
                                      Mark in progress
                                    </button>
                                  )}

                                {mayClose && (
                                  <button
                                    type="button"
                                    className="co-text-button"
                                    disabled={busy}
                                    onClick={() =>
                                      void closeConsultation(item)
                                    }
                                  >
                                    Close consultation
                                  </button>
                                )}
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="co-messaging">
                    <aside className="co-contacts">
                      <div className="co-contacts-heading">
                        <strong>Project team</strong>
                        <small>Choose a conversation</small>
                      </div>

                      {participants.length === 0 ? (
                        <div className="co-empty co-small-empty">
                          No other project members assigned.
                        </div>
                      ) : (
                        participants.map((person) => {
                          const unread = messages.filter(
                            (message) =>
                              message.sender_id === person.id &&
                              message.recipient_id === user.id &&
                              !message.is_read,
                          ).length;

                          return (
                            <button
                              type="button"
                              key={person.id}
                              className={`co-contact ${
                                recipientId === person.id
                                  ? "active"
                                  : ""
                              }`}
                              onClick={() =>
                                selectRecipient(person.id)
                              }
                            >
                              <span className="co-avatar">
                                {person.name.charAt(0).toUpperCase()}
                              </span>
                              <span className="co-contact-info">
                                <strong>{person.name}</strong>
                                <small>{person.role}</small>
                              </span>
                              {unread > 0 && (
                                <span className="co-count">
                                  {unread}
                                </span>
                              )}
                            </button>
                          );
                        })
                      )}
                    </aside>

                    <div className="co-chat">
                      {!recipientId ? (
                        <div className="co-chat-placeholder">
                          <MessageSquare size={34} />
                          <h3>Project conversations</h3>
                          <p>
                            Select a team member to view messages
                            or start a conversation.
                          </p>
                        </div>
                      ) : (
                        <>
                          <div className="co-chat-heading">
                            <div>
                              <strong>{getUserName(recipientId)}</strong>
                              <span>
                                Project conversation
                              </span>
                            </div>
                            <button
                              type="button"
                              className="co-text-button"
                              disabled={busy}
                              onClick={() =>
                                void markConversationRead(recipientId)
                              }
                            >
                              Mark read
                            </button>
                          </div>

                          <div className="co-message-list">
                            {conversation.length === 0 ? (
                              <div className="co-empty">
                                No messages yet. Start the conversation.
                              </div>
                            ) : (
                              conversation.map((message) => {
                                const own =
                                  message.sender_id === user.id;

                                return (
                                  <div
                                    key={message.id}
                                    className={`co-message ${
                                      own ? "own" : "received"
                                    }`}
                                  >
                                    <div className="co-bubble">
                                      <p>{message.content}</p>
                                      <div className="co-message-meta">
                                        <span>
                                          {displayDate(message.created_at)}
                                        </span>
                                        {own &&
                                          (message.is_read ? (
                                            <CheckCheck size={14} />
                                          ) : (
                                            <Check size={14} />
                                          ))}
                                      </div>
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>

                          <form
                            className="co-compose"
                            onSubmit={sendMessage}
                          >
                            <textarea
                              aria-label="Write a message"
                              placeholder="Write your message..."
                              maxLength={5000}
                              rows={2}
                              required
                              value={messageText}
                              onChange={(event) =>
                                setMessageText(event.target.value)
                              }
                            />
                            <button
                              type="submit"
                              className="co-button co-primary"
                              disabled={
                                busy || !messageText.trim()
                              }
                            >
                              <Send size={16} />
                              Send
                            </button>
                          </form>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </section>
            </>
          )}
        </main>
      </div>

      {consultationModal && (
        <div className="co-overlay">
          <section
            className="co-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="co-modal-title"
          >
            <div className="co-modal-header">
              <div>
                <p className="co-eyebrow">
                  PROJECT CONSULTATION
                </p>
                <h2 id="co-modal-title">
                  {editingConsultation
                    ? "Edit consultation"
                    : "New consultation"}
                </h2>
              </div>

              <button
                type="button"
                aria-label="Close"
                disabled={busy}
                onClick={() => setConsultationModal(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form
              className="co-form"
              onSubmit={saveConsultation}
            >
              <label>
                Subject
                <input
                  required
                  minLength={2}
                  maxLength={200}
                  value={form.subject}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      subject: event.target.value,
                    })
                  }
                  placeholder="Structural design clarification"
                />
              </label>

              <label>
                Description
                <textarea
                  required
                  minLength={2}
                  rows={5}
                  value={form.description}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      description: event.target.value,
                    })
                  }
                  placeholder="Describe the issue or question"
                />
              </label>

              <div className="co-form-grid">
                <label>
                  Priority
                  <select
                    value={form.priority}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        priority: event.target.value as Priority,
                      })
                    }
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </label>

                <label>
                  Assign to
                  <select
                    value={form.assigned_to}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        assigned_to: event.target.value,
                      })
                    }
                  >
                    <option value="">Unassigned</option>
                    {participants.map((person) => (
                      <option
                        key={person.id}
                        value={person.id}
                      >
                        {person.name} ({person.role})
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {error && (
                <p className="co-form-error">{error}</p>
              )}

              <div className="co-form-actions">
                <button
                  type="button"
                  className="co-button co-secondary"
                  disabled={busy}
                  onClick={() => setConsultationModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="co-button co-primary"
                  disabled={busy}
                >
                  {busy ? "Saving..." : "Save consultation"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {responseModal && responseConsultation && (
        <div className="co-overlay">
          <section
            className="co-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="co-response-title"
          >
            <div className="co-modal-header">
              <div>
                <p className="co-eyebrow">
                  CONSULTATION RESPONSE
                </p>
                <h2 id="co-response-title">
                  Respond to consultation
                </h2>
              </div>

              <button
                type="button"
                aria-label="Close"
                disabled={busy}
                onClick={() => setResponseModal(false)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="co-response-context">
              <strong>{responseConsultation.subject}</strong>
              <p>{responseConsultation.description}</p>
            </div>

            <form
              className="co-form"
              onSubmit={submitResponse}
            >
              <label>
                Response
                <textarea
                  required
                  minLength={2}
                  rows={6}
                  value={responseText}
                  onChange={(event) =>
                    setResponseText(event.target.value)
                  }
                  placeholder="Enter your response"
                />
              </label>

              <p className="co-hint">
                Submitting a response marks the consultation
                as resolved.
              </p>

              {error && (
                <p className="co-form-error">{error}</p>
              )}

              <div className="co-form-actions">
                <button
                  type="button"
                  className="co-button co-secondary"
                  disabled={busy}
                  onClick={() => setResponseModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="co-button co-primary"
                  disabled={busy}
                >
                  {busy ? "Submitting..." : "Submit response"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
