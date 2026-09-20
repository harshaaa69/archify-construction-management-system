export type UserRole =
  | "client"
  | "architect"
  | "civil_engineer"
  | "contractor"
  | "worker"
  | "admin";

export interface User {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  is_active: boolean;
  is_verified: boolean;
}

export interface RegisterPayload {
  full_name: string;
  email: string;
  phone: string | null;
  password: string;
  role: Exclude<UserRole, "admin">;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  user: User;
}