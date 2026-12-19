import type { Choice } from "@/components/ui/Form";

/**
 * Mirrors of the backend TextChoices.
 *
 * Kept here rather than fetched because they are part of the API contract,
 * not data: a value the server does not know is a bug to catch in review, and
 * a round trip for six fixed options on every form would be waste.
 */
const choices = (pairs: Array<[string, string]>): Choice[] =>
  pairs.map(([value, label]) => ({ value, label }));

export const ORGANISATION_TYPES = choices([
  ["partnership", "Partnership Firm"],
  ["llp", "LLP"],
  ["sme", "SME / MSME"],
  ["corporate", "Corporate"],
  ["association", "Association / Trust / NGO"],
  ["government", "Government / Semi-Government"],
  ["bank", "Cooperative / Private / Public-sector Bank"],
  ["other", "Other"],
]);

export const USER_ROLES = choices([
  ["client", "Client User"],
  ["consultant", "ORA Consultant"],
  ["manager", "ORA Manager"],
  ["admin", "ORA Administrator"],
]);

export const LEAD_STATUSES = choices([
  ["new", "New"],
  ["contacted", "Contacted"],
  ["qualified", "Qualified"],
  ["consultation", "Consultation Scheduled"],
  ["proposal", "Proposal Sent"],
  ["won", "Won"],
  ["lost", "Lost"],
]);

export const LEAD_SOURCES = choices([
  ["website", "Website Enquiry"],
  ["portal", "Client Portal Request"],
  ["referral", "Referral"],
  ["outreach", "Direct Outreach"],
  ["other", "Other"],
]);

export const CONSULTATION_STATUSES = choices([
  ["requested", "Requested"],
  ["scheduled", "Scheduled"],
  ["completed", "Completed"],
  ["cancelled", "Cancelled"],
]);

export const ENGAGEMENT_MODELS = choices([
  ["retainership", "Retainership"],
  ["one_time", "One-Time Assignment"],
  ["custom", "Custom Engagement"],
]);

export const PROPOSAL_STATUSES = choices([
  ["draft", "Draft"],
  ["sent", "Sent to Client"],
  ["accepted", "Accepted"],
  ["declined", "Declined"],
  ["withdrawn", "Withdrawn"],
  ["expired", "Expired"],
]);

export const CONTRACT_STATUSES = choices([
  ["draft", "Draft"],
  ["awaiting_signature", "Awaiting Signature"],
  ["active", "Active"],
  ["completed", "Completed"],
  ["terminated", "Terminated"],
]);

export const ENGAGEMENT_STATUSES = choices([
  ["not_started", "Not Started"],
  ["in_progress", "In Progress"],
  ["on_hold", "On Hold"],
  ["completed", "Completed"],
  ["cancelled", "Cancelled"],
]);

export const MILESTONE_STATUSES = choices([
  ["pending", "Pending"],
  ["in_progress", "In Progress"],
  ["completed", "Completed"],
  ["blocked", "Blocked"],
]);

export const PAYMENT_STATUSES = choices([
  ["due", "Due"],
  ["partially_paid", "Partially Paid"],
  ["paid", "Paid"],
  ["overdue", "Overdue"],
  ["cancelled", "Cancelled"],
]);

export const REPORT_STATUSES = choices([
  ["draft", "Draft"],
  ["in_review", "In Review"],
  ["published", "Published to Client"],
  ["archived", "Archived"],
]);

export const REPORT_TYPES = choices([
  ["risk_assessment", "Risk Assessment Report"],
  ["risk_register", "Risk Register"],
  ["mitigation_plan", "Mitigation Plan"],
  ["sop", "SOP / Framework Document"],
  ["executive_summary", "Executive Summary"],
  ["board_summary", "Board Risk Summary"],
  ["other", "Other"],
]);

export const CURRENCIES = choices([
  ["INR", "INR — Indian Rupee"],
  ["USD", "USD — US Dollar"],
  ["AED", "AED — UAE Dirham"],
]);

export const PARTNER_TYPES = choices([
  ["community", "Community Partner"],
  ["knowledge", "Knowledge Partner"],
  ["outreach", "Outreach Partner"],
  ["supporting", "Supporting Partner"],
  ["other", "Other"],
]);
