/** Shapes this app reads from Meridian. Rows are the tables' own columns. */

export interface Requisition {
  requisition_id: string;
  role_title: string;
  department?: string | null;
  location?: string | null;
  seniority?: string | null;
  min_years?: number | null;
  kpis?: string | null;
  mandatory_licence_terms?: string[] | null;
  aircraft_types?: string | null;
  hiring_manager?: string | null;
  jd_text?: string | null;
  search_query?: string | null;
  jd_status?: string | null;
}

export interface Candidate {
  profile_url: string;
  requisition_id: string;
  full_name?: string | null;
  email?: string | null;
  current_title?: string | null;
  current_company?: string | null;
  location?: string | null;
  fitment_score?: number | null;
  meets_requirements?: boolean | null;
  status?: string | null;
  meet_link?: string | null;
  invited_at?: string | null;
  [column: string]: unknown;
}

export interface Column {
  name: string;
  type: string;
  required?: boolean;
  options?: string[];
}

/** One run of an agent, as Meridian reports it (`GET /api/agents/{agent}/runs/{id}`). */
export interface Run {
  activity_id: string;
  status: string;
  returns: Record<string, unknown> | null;
  waiting: { activity_id: string; title: string; approvals_url?: string }[];
  message?: string | null;
}
