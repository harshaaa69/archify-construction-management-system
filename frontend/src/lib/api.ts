import {
  LoginPayload,
  LoginResponse,
  RegisterPayload,
  User,
  UserRole,
} from "@/types/auth";
import {
  Project,
  ProjectCreatePayload,
  ProjectUpdatePayload,
} from "@/types/project";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  if (!API_URL) {
    throw new Error("API URL is not configured");
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.detail || "Something went wrong");
  }

  return data as T;
}

export function registerUser(payload: RegisterPayload) {
  return request<User>("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function loginUser(payload: LoginPayload) {
  return request<LoginResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getCurrentUser(token: string) {
  return request<User>("/auth/me", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export function getUsers(
  token: string,
  role?: UserRole,
) {
  const query = role ? `?role=${role}` : "";

  return request<User[]>(`/users${query}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export function getProjects(token: string) {
  return request<Project[]>("/projects", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export function getProject(
  token: string,
  projectId: string,
) {
  return request<Project>(`/projects/${projectId}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export function createProject(
  token: string,
  payload: ProjectCreatePayload,
) {
  return request<Project>("/projects", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
}

export function updateProject(
  token: string,
  projectId: string,
  payload: ProjectUpdatePayload,
) {
  return request<Project>(`/projects/${projectId}`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
}

export async function deleteProject(
  token: string,
  projectId: string,
) {
  if (!API_URL) {
    throw new Error("API URL is not configured");
  }

  const response = await fetch(
    `${API_URL}/projects/${projectId}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.detail || "Unable to delete project");
  }
}