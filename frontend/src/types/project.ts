export type ProjectStatus =
  | "planning"
  | "in_progress"
  | "on_hold"
  | "completed"
  | "cancelled";

export interface Project {
  id: string;
  name: string;
  description: string | null;
  location: string;
  project_type: string;
  status: ProjectStatus;
  budget: string;
  actual_cost: string;
  progress_percentage: number;
  start_date: string | null;
  expected_end_date: string | null;
  actual_end_date: string | null;
  client_id: string;
  architect_id: string | null;
  civil_engineer_id: string | null;
  contractor_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectCreatePayload {
  name: string;
  description: string | null;
  location: string;
  project_type: string;
  budget: number;
  start_date: string | null;
  expected_end_date: string | null;
}

export interface ProjectUpdatePayload {
  name?: string;
  description?: string | null;
  location?: string;
  project_type?: string;
  status?: ProjectStatus;
  budget?: number;
  actual_cost?: number;
  progress_percentage?: number;
  start_date?: string | null;
  expected_end_date?: string | null;
  actual_end_date?: string | null;
  architect_id?: string | null;
  civil_engineer_id?: string | null;
  contractor_id?: string | null;
}