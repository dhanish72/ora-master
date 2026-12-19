export type UserRole = "client" | "consultant" | "manager" | "admin";

export interface Organisation {
  uuid: string;
  name: string;
  legal_name: string;
  organisation_type: string;
  organisation_type_display: string;
  industry: string;
  website: string;
  city: string;
  state: string;
  country: string;
  gstin: string;
  is_active: boolean;
  created_at: string;
}

export interface User {
  uuid: string;
  email: string;
  full_name: string;
  job_title: string;
  phone: string;
  role: UserRole;
  role_display: string;
  organisation: Organisation | null;
  is_primary_contact: boolean;
  is_email_verified: boolean;
  is_ora_staff: boolean;
  is_ora_manager: boolean;
  date_joined: string;
}

/**
 * A user as the admin console sees them.
 *
 * The API returns one of two shapes for the same record: an ORA manager gets
 * the write serializer, where `organisation` is a uuid beside
 * `organisation_name`; everyone else gets the read serializer, where it is
 * the nested object. The console renders both so a consultant can still
 * browse the directory.
 */
export interface AdminUser extends Omit<User, "organisation"> {
  organisation: string | Organisation | null;
  organisation_name?: string | null;
  is_active?: boolean;
}

export interface PracticeArea {
  uuid: string;
  code: string;
  name: string;
  slug: string;
  summary: string;
  description: string;
  display_order: number;
  is_published: boolean;
  service_count: number;
}

export type PartnerTypeCode =
  | "community"
  | "knowledge"
  | "outreach"
  | "supporting"
  | "other";

export interface Partner {
  uuid: string;
  name: string;
  slug: string;
  partner_type: PartnerTypeCode;
  partner_type_display: string;
  /** A signed, short-lived URL. Do not store it; re-read the partner. */
  logo: string | null;
  logo_filename: string;
  website: string;
  blurb: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type EngagementModelCode = "retainership" | "one_time" | "custom";

export interface ServiceMilestone {
  uuid: string;
  service?: string;
  name: string;
  description: string;
  display_order: number;
  typical_duration_days: number | null;
}

export interface Service {
  uuid: string;
  title: string;
  slug: string;
  summary: string;
  description: string;
  practice_area: PracticeArea;
  engagement_model: EngagementModelCode;
  engagement_model_display: string;
  typical_timeline: string;
  deliverables: string[];
  milestones: ServiceMilestone[];
  is_published: boolean;
  display_order: number;
}

export interface Paginated<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface EnquiryPayload {
  contact_name: string;
  contact_email: string;
  contact_phone?: string;
  company_name?: string;
  message: string;
  practice_area_slug?: string | null;
  service_slug?: string | null;
}

export type MilestoneStatus = "pending" | "in_progress" | "completed" | "blocked";

export interface EngagementMilestone {
  uuid: string;
  engagement: string;
  name: string;
  description: string;
  status: MilestoneStatus;
  status_display: string;
  display_order: number;
  due_date: string | null;
  completed_at: string | null;
  client_visible_note: string;
}

export interface Engagement {
  uuid: string;
  reference: string;
  organisation: string;
  organisation_name: string;
  contract: string | null;
  service: string | null;
  lead_consultant: string | null;
  team: string[];
  title: string;
  summary: string;
  status: string;
  status_display: string;
  lead_consultant_name: string | null;
  start_date: string | null;
  target_end_date: string | null;
  actual_end_date: string | null;
  progress_percent: number;
  milestones: EngagementMilestone[];
  created_at: string;
}

export interface Proposal {
  uuid: string;
  reference: string;
  organisation: string;
  organisation_name: string;
  consultation: string | null;
  service: string | null;
  service_title: string | null;
  title: string;
  scope_summary: string;
  deliverables: string[];
  engagement_model: string;
  estimated_duration: string;
  fee_amount: string | null;
  currency: string;
  fee_notes: string;
  document: string | null;
  status: string;
  status_display: string;
  valid_until: string | null;
  sent_at: string | null;
  responded_at: string | null;
  client_response_note: string;
  created_at: string;
}

export interface Contract {
  uuid: string;
  reference: string;
  organisation: string;
  organisation_name: string;
  proposal: string | null;
  notes?: string;
  title: string;
  status: string;
  status_display: string;
  start_date: string | null;
  end_date: string | null;
  contract_value: string | null;
  currency: string;
  unsigned_document: string | null;
  signed_document: string | null;
  signed_at: string | null;
  signed_by_name: string;
  created_at: string;
}

export interface Invoice {
  uuid: string;
  reference: string;
  organisation: string;
  organisation_name: string;
  engagement: string | null;
  contract: string | null;
  payment_reference?: string;
  notes?: string;
  description: string;
  amount: string;
  tax_amount: string;
  total_amount: string;
  balance_due: string;
  currency: string;
  issue_date: string;
  due_date: string | null;
  status: string;
  status_display: string;
  amount_paid: string;
  paid_at: string | null;
}

export interface Report {
  uuid: string;
  reference: string;
  organisation: string;
  organisation_name: string;
  engagement: string | null;
  engagement_reference: string | null;
  title: string;
  report_type: string;
  report_type_display: string;
  summary: string;
  document: string | null;
  version: number;
  status: string;
  status_display: string;
  published_at: string | null;
  authored_by_name: string | null;
  download_count: number;
  created_at: string;
}

export interface Lead {
  uuid: string;
  organisation: string | null;
  practice_area: string | null;
  service: string | null;
  owner: string | null;
  contact_name: string;
  contact_email: string;
  contact_phone: string;
  company_name: string;
  organisation_name: string | null;
  practice_area_name: string | null;
  service_title: string | null;
  message: string;
  status: string;
  status_display: string;
  source: string;
  source_display: string;
  owner_name: string | null;
  internal_notes: string;
  created_at: string;
}

export interface Consultation {
  uuid: string;
  organisation: string;
  lead: string | null;
  consultant: string | null;
  requested_by: string | null;
  internal_notes?: string;
  organisation_name: string;
  consultant_name: string | null;
  subject: string;
  agenda: string;
  scheduled_for: string | null;
  duration_minutes: number;
  meeting_link: string;
  status: string;
  status_display: string;
  client_summary: string;
  created_at: string;
}

export interface ClientDashboard {
  organisation: string | null;
  open_proposals: number;
  active_contracts: number;
  active_engagements: number;
  available_reports: number;
  invoices_due: number;
  engagement_progress: Array<{
    uuid: string;
    reference: string;
    title: string;
    status: string;
    progress_percent: number;
  }>;
}

export interface OperationsOverview {
  total_leads: number;
  open_leads: number;
  client_organisations: number;
  proposals_awaiting_response: number;
  active_engagements: number;
  published_reports: number;
  revenue_collected: string | number;
  revenue_outstanding: string | number;
  leads_by_status: Array<{ status: string; count: number }>;
  engagements_by_status: Array<{ status: string; count: number }>;
}
