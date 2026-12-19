import type {
  AdminUser,
  Consultation,
  Contract,
  Engagement,
  EngagementMilestone,
  Invoice,
  Lead,
  Organisation,
  Partner,
  PracticeArea,
  Proposal,
  Report,
  Service,
  ServiceMilestone,
} from "@/types/api";

import type { Resource } from "./crud";
import type { FieldSpec } from "./schema";
import {
  CONSULTATION_STATUSES,
  CONTRACT_STATUSES,
  CURRENCIES,
  ENGAGEMENT_MODELS,
  ENGAGEMENT_STATUSES,
  LEAD_SOURCES,
  LEAD_STATUSES,
  ORGANISATION_TYPES,
  PARTNER_TYPES,
  PAYMENT_STATUSES,
  PROPOSAL_STATUSES,
  REPORT_STATUSES,
  REPORT_TYPES,
  USER_ROLES,
} from "./choices";

const byUuid = (row: { uuid: string }) => row.uuid;
const bySlug = (row: { slug: string }) => row.slug;

/** Caches that the ops dashboards read, so a write there shows up at once. */
const OPS = ["ops-overview"];

export const practiceAreaResource: Resource<PracticeArea> = {
  key: "admin-practice-areas",
  path: "/catalog/practice-areas/",
  lookup: bySlug,
  invalidates: ["practice-areas", "admin-options", "services"],
};

export const practiceAreaFields: FieldSpec[] = [
  { name: "code", label: "Code", kind: "text", required: true, hint: "Two digits, e.g. 01" },
  { name: "name", label: "Name", kind: "text", required: true },
  { name: "summary", label: "Summary", kind: "textarea", required: true, rows: 2, hint: "One or two lines, shown on the services page." },
  { name: "description", label: "Description", kind: "textarea", rows: 5 },
  { name: "display_order", label: "Display order", kind: "number", hint: "Lower numbers come first." },
  { name: "is_published", label: "Visible on the public website", kind: "checkbox" },
];

export const serviceResource: Resource<Service> = {
  key: "admin-services",
  path: "/catalog/services/",
  lookup: bySlug,
  invalidates: ["ops-services", "services", "admin-options"],
};

export const serviceFields: FieldSpec[] = [
  { name: "title", label: "Title", kind: "text", required: true, wide: true },
  { name: "practice_area_uuid", label: "Practice area", kind: "ref", ref: "practiceArea", required: true },
  { name: "engagement_model", label: "Engagement model", kind: "select", choices: ENGAGEMENT_MODELS, required: true },
  { name: "summary", label: "Summary", kind: "textarea", required: true, rows: 2 },
  { name: "description", label: "Description", kind: "textarea", rows: 6 },
  { name: "typical_timeline", label: "Typical timeline", kind: "text", placeholder: "4–6 weeks" },
  { name: "display_order", label: "Display order", kind: "number" },
  { name: "deliverables", label: "Deliverables", kind: "list", hint: "Listed on the service page and copied into proposals." },
  { name: "is_published", label: "Visible on the public website", kind: "checkbox" },
];

export const serviceMilestoneResource: Resource<ServiceMilestone> = {
  key: "admin-service-milestones",
  path: "/catalog/service-milestones/",
  lookup: byUuid,
  invalidates: ["admin-services", "ops-services", "services"],
};

export const serviceMilestoneFields: FieldSpec[] = [
  { name: "service", label: "Service", kind: "ref", ref: "service", required: true, wide: true },
  { name: "name", label: "Milestone", kind: "text", required: true },
  { name: "display_order", label: "Order", kind: "number" },
  { name: "typical_duration_days", label: "Typical duration (days)", kind: "number" },
  { name: "description", label: "Description", kind: "textarea", rows: 3 },
];

export const organisationResource: Resource<Organisation> = {
  key: "admin-organisations",
  path: "/auth/organisations/",
  lookup: byUuid,
  invalidates: ["ops-organisations", "admin-options", ...OPS],
};

export const organisationFields: FieldSpec[] = [
  { name: "name", label: "Name", kind: "text", required: true },
  { name: "legal_name", label: "Registered legal name", kind: "text" },
  { name: "organisation_type", label: "Type", kind: "select", choices: ORGANISATION_TYPES, required: true },
  { name: "industry", label: "Industry", kind: "text" },
  { name: "website", label: "Website", kind: "url", placeholder: "https://" },
  { name: "gstin", label: "GSTIN", kind: "text" },
  { name: "city", label: "City", kind: "text" },
  { name: "state", label: "State", kind: "text" },
  { name: "country", label: "Country", kind: "text" },
];

export const userResource: Resource<AdminUser> = {
  key: "admin-users",
  path: "/auth/users/",
  lookup: byUuid,
  invalidates: ["ops-team", "admin-options"],
};

export const userFields: FieldSpec[] = [
  { name: "full_name", label: "Full name", kind: "text", required: true },
  { name: "email", label: "Email", kind: "email", required: true, hint: "Used to sign in." },
  { name: "role", label: "Role", kind: "select", choices: USER_ROLES, required: true },
  {
    name: "organisation",
    label: "Organisation",
    kind: "ref",
    ref: "organisation",
    hint: "Required for a client account; leave empty for ORA staff.",
  },
  { name: "job_title", label: "Job title", kind: "text" },
  { name: "phone", label: "Phone", kind: "tel" },
  {
    name: "password",
    label: "Password",
    kind: "password",
    requiredOnCreate: true,
    hint: "At least 8 characters, not a common phrase.",
  },
  { name: "is_primary_contact", label: "Primary contact for their organisation", kind: "checkbox" },
  { name: "is_active", label: "Account is active", kind: "checkbox", editOnly: true },
];

export const leadResource: Resource<Lead> = {
  key: "admin-leads",
  path: "/crm/leads/",
  lookup: byUuid,
  invalidates: ["ops-leads", ...OPS],
};

export const leadFields: FieldSpec[] = [
  { name: "contact_name", label: "Contact name", kind: "text", required: true },
  { name: "contact_email", label: "Contact email", kind: "email", required: true },
  { name: "contact_phone", label: "Phone", kind: "tel" },
  { name: "company_name", label: "Company", kind: "text" },
  { name: "status", label: "Status", kind: "select", choices: LEAD_STATUSES, required: true },
  { name: "source", label: "Source", kind: "select", choices: LEAD_SOURCES, required: true },
  { name: "practice_area", label: "Practice area", kind: "ref", ref: "practiceArea" },
  { name: "service", label: "Service", kind: "ref", ref: "service" },
  { name: "organisation", label: "Linked organisation", kind: "ref", ref: "organisation", hint: "Set once the lead becomes a client." },
  { name: "owner", label: "Owner", kind: "ref", ref: "staff" },
  { name: "message", label: "Enquiry", kind: "textarea", rows: 4 },
  { name: "internal_notes", label: "Internal notes", kind: "textarea", rows: 3, hint: "Never shown to the client." },
];

export const consultationResource: Resource<Consultation> = {
  key: "admin-consultations",
  path: "/crm/consultations/",
  lookup: byUuid,
  invalidates: ["ops-consultations", "portal-consultations", "admin-options", ...OPS],
};

export const consultationFields: FieldSpec[] = [
  { name: "organisation", label: "Organisation", kind: "ref", ref: "organisation", required: true },
  { name: "consultant", label: "Consultant", kind: "ref", ref: "staff" },
  { name: "subject", label: "Subject", kind: "text", required: true, wide: true },
  { name: "status", label: "Status", kind: "select", choices: CONSULTATION_STATUSES, required: true },
  { name: "scheduled_for", label: "Scheduled for", kind: "datetime" },
  { name: "duration_minutes", label: "Duration (minutes)", kind: "number" },
  { name: "meeting_link", label: "Meeting link", kind: "url", placeholder: "https://" },
  { name: "lead", label: "From lead", kind: "ref", ref: "lead", hint: "Optional link back to the originating enquiry." },
  { name: "agenda", label: "Agenda", kind: "textarea", rows: 4 },
  { name: "client_summary", label: "Summary for the client", kind: "textarea", rows: 3, hint: "Visible in the client portal." },
  { name: "internal_notes", label: "Internal notes", kind: "textarea", rows: 3, hint: "Never shown to the client." },
];

export const proposalResource: Resource<Proposal> = {
  key: "admin-proposals",
  path: "/delivery/proposals/",
  lookup: byUuid,
  multipart: true,
  invalidates: ["ops-proposals", "portal-proposals", "admin-options", ...OPS],
};

export const proposalFields: FieldSpec[] = [
  { name: "organisation", label: "Organisation", kind: "ref", ref: "organisation", required: true },
  { name: "service", label: "Service", kind: "ref", ref: "service" },
  { name: "title", label: "Title", kind: "text", required: true, wide: true },
  { name: "status", label: "Status", kind: "select", choices: PROPOSAL_STATUSES, editOnly: true, hint: "Use the Send action to move a draft to sent." },
  { name: "engagement_model", label: "Engagement model", kind: "select", choices: ENGAGEMENT_MODELS },
  { name: "estimated_duration", label: "Estimated duration", kind: "text", placeholder: "6 weeks" },
  { name: "fee_amount", label: "Fee", kind: "decimal" },
  { name: "currency", label: "Currency", kind: "select", choices: CURRENCIES },
  { name: "valid_until", label: "Valid until", kind: "date" },
  { name: "consultation", label: "From consultation", kind: "ref", ref: "consultation" },
  { name: "scope_summary", label: "Scope", kind: "textarea", required: true, rows: 5 },
  { name: "deliverables", label: "Deliverables", kind: "list" },
  { name: "fee_notes", label: "Fee notes", kind: "textarea", rows: 2 },
  { name: "document", label: "Proposal document", kind: "file", accept: ".pdf,.doc,.docx" },
];

export const contractResource: Resource<Contract> = {
  key: "admin-contracts",
  path: "/delivery/contracts/",
  lookup: byUuid,
  multipart: true,
  invalidates: ["portal-contracts", "admin-options", ...OPS],
};

export const contractFields: FieldSpec[] = [
  { name: "organisation", label: "Organisation", kind: "ref", ref: "organisation", required: true },
  { name: "proposal", label: "From proposal", kind: "ref", ref: "proposal" },
  { name: "title", label: "Title", kind: "text", required: true, wide: true },
  { name: "status", label: "Status", kind: "select", choices: CONTRACT_STATUSES, required: true },
  { name: "contract_value", label: "Contract value", kind: "decimal" },
  { name: "currency", label: "Currency", kind: "select", choices: CURRENCIES },
  { name: "start_date", label: "Start date", kind: "date" },
  { name: "end_date", label: "End date", kind: "date" },
  { name: "signed_by_name", label: "Signed by", kind: "text" },
  { name: "unsigned_document", label: "Unsigned agreement", kind: "file", accept: ".pdf,.doc,.docx" },
  { name: "signed_document", label: "Signed agreement", kind: "file", accept: ".pdf" },
  { name: "notes", label: "Internal notes", kind: "textarea", rows: 3 },
];

export const engagementResource: Resource<Engagement> = {
  key: "admin-engagements",
  path: "/delivery/engagements/",
  lookup: byUuid,
  invalidates: ["ops-engagements", "portal-engagements", "admin-options", ...OPS],
};

export const engagementFields: FieldSpec[] = [
  { name: "organisation", label: "Organisation", kind: "ref", ref: "organisation", required: true },
  { name: "contract", label: "Contract", kind: "ref", ref: "contract" },
  { name: "title", label: "Title", kind: "text", required: true, wide: true },
  { name: "service", label: "Service", kind: "ref", ref: "service", hint: "Lets you copy the template milestones." },
  { name: "status", label: "Status", kind: "select", choices: ENGAGEMENT_STATUSES, required: true },
  { name: "lead_consultant", label: "Lead consultant", kind: "ref", ref: "staff" },
  { name: "start_date", label: "Start date", kind: "date" },
  { name: "target_end_date", label: "Target end date", kind: "date" },
  { name: "actual_end_date", label: "Actual end date", kind: "date", editOnly: true },
  { name: "summary", label: "Summary", kind: "textarea", rows: 4 },
  { name: "team", label: "Team", kind: "refs", ref: "staff" },
];

export const engagementMilestoneResource: Resource<EngagementMilestone> = {
  key: "admin-engagement-milestones",
  path: "/delivery/milestones/",
  lookup: byUuid,
  invalidates: ["admin-engagements", "ops-engagements", "portal-engagements", ...OPS],
};

export const engagementMilestoneFields: FieldSpec[] = [
  { name: "engagement", label: "Engagement", kind: "ref", ref: "engagement", required: true, wide: true },
  { name: "name", label: "Milestone", kind: "text", required: true },
  { name: "display_order", label: "Order", kind: "number" },
  { name: "due_date", label: "Due date", kind: "date" },
  { name: "description", label: "Description", kind: "textarea", rows: 3 },
  { name: "client_visible_note", label: "Note for the client", kind: "textarea", rows: 2, hint: "Shown on the portal timeline." },
];

export const invoiceResource: Resource<Invoice> = {
  key: "admin-invoices",
  path: "/delivery/invoices/",
  lookup: byUuid,
  invalidates: ["portal-invoices", ...OPS],
};

export const invoiceFields: FieldSpec[] = [
  { name: "organisation", label: "Organisation", kind: "ref", ref: "organisation", required: true },
  { name: "engagement", label: "Engagement", kind: "ref", ref: "engagement" },
  { name: "contract", label: "Contract", kind: "ref", ref: "contract" },
  { name: "status", label: "Status", kind: "select", choices: PAYMENT_STATUSES, required: true },
  { name: "description", label: "Description", kind: "text", required: true, wide: true },
  { name: "amount", label: "Amount", kind: "decimal", required: true },
  { name: "tax_amount", label: "Tax", kind: "decimal" },
  { name: "currency", label: "Currency", kind: "select", choices: CURRENCIES },
  { name: "amount_paid", label: "Amount received", kind: "decimal" },
  { name: "issue_date", label: "Issue date", kind: "date", required: true },
  { name: "due_date", label: "Due date", kind: "date" },
  { name: "payment_reference", label: "Payment reference", kind: "text" },
  { name: "notes", label: "Internal notes", kind: "textarea", rows: 2 },
];

export const reportResource: Resource<Report> = {
  key: "admin-reports",
  path: "/reports/reports/",
  lookup: byUuid,
  multipart: true,
  invalidates: ["ops-reports", "portal-reports", ...OPS],
};

export const reportFields: FieldSpec[] = [
  { name: "organisation", label: "Organisation", kind: "ref", ref: "organisation", required: true },
  { name: "engagement", label: "Engagement", kind: "ref", ref: "engagement" },
  { name: "title", label: "Title", kind: "text", required: true, wide: true },
  { name: "report_type", label: "Type", kind: "select", choices: REPORT_TYPES, required: true },
  { name: "status", label: "Status", kind: "select", choices: REPORT_STATUSES, editOnly: true, hint: "Use the Publish action to release it to the client." },
  { name: "version", label: "Version", kind: "number" },
  { name: "summary", label: "Summary", kind: "textarea", rows: 4 },
  { name: "document", label: "Report document", kind: "file", accept: ".pdf,.doc,.docx,.xlsx" },
];

export const partnerResource: Resource<Partner> = {
  key: "admin-partners",
  path: "/marketing/partners/",
  lookup: bySlug,
  multipart: true,
  invalidates: ["partners"],
};

export const partnerFields: FieldSpec[] = [
  { name: "name", label: "Name", kind: "text", required: true, wide: true },
  { name: "partner_type", label: "Partner type", kind: "select", choices: PARTNER_TYPES, required: true },
  { name: "website", label: "Website", kind: "url", placeholder: "https://" },
  {
    name: "logo",
    label: "Logo",
    kind: "file",
    accept: "image/png,image/jpeg,image/webp,image/svg+xml",
    wide: true,
    hint: "A transparent PNG at 1000px or wider prints cleanly on a flyer.",
  },
  { name: "blurb", label: "Credit line", kind: "textarea", rows: 2, wide: true, hint: "How the partnership is described wherever the logo appears." },
  { name: "display_order", label: "Display order", kind: "number", hint: "Lower numbers come first." },
  { name: "is_active", label: "Currently a partner", kind: "checkbox", hint: "Clear this instead of deleting, so past material still makes sense." },
];
