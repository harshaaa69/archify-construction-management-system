import { UserRole } from "@/types/auth";

export type PlanStatus =
  | "draft"
  | "submitted"
  | "revision_requested"
  | "engineer_approved"
  | "client_approved";

export interface BuildingPlan {
  id: string;
  project_id: string;
  uploaded_by: string;
  title: string;
  description: string | null;
  version: number;
  original_file_name: string;
  file_type: string;
  status: PlanStatus;
  review_note: string | null;
  created_at: string;
  updated_at: string;
}

export interface BuildingPlanReview {
  id: string;
  plan_id: string;
  reviewed_by: string;
  reviewer_name: string;
  reviewer_role: UserRole;
  previous_status: PlanStatus;
  new_status: PlanStatus;
  review_note: string | null;
  created_at: string;
}