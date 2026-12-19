import { Badge, StatusBadge } from "@/components/ui/Badge";
import type { Column } from "@/components/ui/DataTable";
import { AdminScreen, type RowAction } from "@/features/admin/AdminScreen";
import { useAdminAction } from "@/features/admin/crud";
import {
  consultationFields,
  consultationResource,
  leadFields,
  leadResource,
  proposalFields,
  proposalResource,
} from "@/features/admin/registry";
import { formatCurrency, formatDate, formatDateTime, mediaUrl } from "@/lib/format";
import type { Consultation, Lead, Proposal } from "@/types/api";

export function AdminLeads() {
  const columns: Array<Column<Lead>> = [
    {
      key: "contact",
      header: "Contact",
      cell: (row) => (
        <>
          <p className="font-medium text-navy-900">{row.contact_name}</p>
          <p className="mt-0.5 text-xs text-steel-500">{row.contact_email}</p>
        </>
      ),
    },
    {
      key: "company",
      header: "Company",
      cell: (row) => (
        <span className="text-sm text-steel-700">{row.company_name || row.organisation_name || "—"}</span>
      ),
    },
    {
      key: "interest",
      header: "Interest",
      cell: (row) => (
        <span className="text-sm text-steel-600">
          {row.service_title ?? row.practice_area_name ?? "—"}
        </span>
      ),
    },
    { key: "status", header: "Status", cell: (row) => <StatusBadge status={row.status} label={row.status_display} /> },
    { key: "source", header: "Source", cell: (row) => <Badge tone="neutral">{row.source_display}</Badge> },
    { key: "owner", header: "Owner", cell: (row) => <span className="text-sm text-steel-600">{row.owner_name ?? "Unassigned"}</span> },
    {
      key: "created",
      header: "Received",
      align: "right",
      cell: (row) => <span className="text-sm text-steel-600">{formatDate(row.created_at)}</span>,
    },
  ];

  return (
    <AdminScreen
      resource={leadResource}
      fields={leadFields}
      columns={columns}
      title="Leads"
      singular="Lead"
      description="Website enquiries and outreach, from first contact to won or lost."
      searchKeys={["contact_name", "contact_email", "company_name", "message"]}
      deleteWarning={(row) =>
        `The enquiry from ${row.contact_name} will be removed, including its internal notes. Mark it Lost instead if you want the history.`
      }
    />
  );
}

export function AdminConsultations() {
  const columns: Array<Column<Consultation>> = [
    {
      key: "subject",
      header: "Consultation",
      cell: (row) => (
        <>
          <p className="font-medium text-navy-900">{row.subject}</p>
          <p className="mt-0.5 text-xs text-steel-500">{row.organisation_name}</p>
        </>
      ),
    },
    { key: "status", header: "Status", cell: (row) => <StatusBadge status={row.status} label={row.status_display} /> },
    {
      key: "when",
      header: "Scheduled",
      cell: (row) => (
        <span className="text-sm text-steel-600">
          {row.scheduled_for ? formatDateTime(row.scheduled_for) : "Not scheduled"}
          {row.scheduled_for && row.duration_minutes ? ` · ${row.duration_minutes} min` : ""}
        </span>
      ),
    },
    { key: "consultant", header: "Consultant", cell: (row) => <span className="text-sm text-steel-600">{row.consultant_name ?? "Unassigned"}</span> },
    {
      key: "link",
      header: "Meeting",
      align: "right",
      cell: (row) =>
        row.meeting_link ? (
          <a
            href={row.meeting_link}
            target="_blank"
            rel="noreferrer"
            className="text-sm font-semibold text-action-500 hover:text-action-600"
          >
            Join
          </a>
        ) : (
          <span className="text-sm text-steel-400">—</span>
        ),
    },
  ];

  return (
    <AdminScreen
      resource={consultationResource}
      fields={consultationFields}
      columns={columns}
      title="Consultations"
      singular="Consultation"
      description="Client requests and the scheduled sessions that answer them."
      searchKeys={["subject", "organisation_name", "agenda"]}
    />
  );
}

export function AdminProposals() {
  const send = useAdminAction(proposalResource, "send");

  const columns: Array<Column<Proposal>> = [
    {
      key: "title",
      header: "Proposal",
      cell: (row) => (
        <>
          <p className="font-medium text-navy-900">{row.title}</p>
          <p className="mt-0.5 text-xs text-steel-500">
            {row.reference} · {row.organisation_name}
          </p>
        </>
      ),
    },
    { key: "status", header: "Status", cell: (row) => <StatusBadge status={row.status} label={row.status_display} /> },
    {
      key: "fee",
      header: "Fee",
      align: "right",
      cell: (row) => (
        <span className="text-sm tabular-nums text-steel-700">
          {formatCurrency(row.fee_amount, row.currency)}
        </span>
      ),
    },
    {
      key: "scope",
      header: "Scope",
      align: "right",
      cell: (row) => (
        <span className="text-xs text-steel-600">
          {row.deliverables.length} deliverable{row.deliverables.length === 1 ? "" : "s"}
        </span>
      ),
    },
    {
      key: "dates",
      header: "Sent / valid",
      align: "right",
      cell: (row) => (
        <span className="text-xs text-steel-600">
          {row.sent_at ? formatDate(row.sent_at) : "Not sent"}
          {row.valid_until ? ` · valid to ${formatDate(row.valid_until)}` : ""}
        </span>
      ),
    },
    {
      key: "doc",
      header: "Document",
      align: "right",
      cell: (row) => {
        const href = mediaUrl(row.document);
        return href ? (
          <a href={href} target="_blank" rel="noreferrer" className="text-sm font-semibold text-action-500 hover:text-action-600">
            Open
          </a>
        ) : (
          <span className="text-sm text-steel-400">—</span>
        );
      },
    },
  ];

  const actions: Array<RowAction<Proposal>> = [
    {
      label: "Send to client",
      variant: "primary",
      // The API refuses any other transition, so only offer it on a draft.
      when: (row) => row.status === "draft",
      pending: send.isPending,
      run: (row) => send.mutate({ id: row.uuid }),
    },
  ];

  return (
    <AdminScreen
      resource={proposalResource}
      fields={proposalFields}
      columns={columns}
      title="Proposals"
      singular="Proposal"
      description="Draft a proposal, attach the signed-off document, then send it to the client portal."
      searchKeys={["title", "reference", "organisation_name", "scope_summary"]}
      rowActions={actions}
      currentFileName={(row) => row.document?.split("/").pop() ?? null}
      deleteWarning={(row) =>
        `${row.reference} will be removed. A contract created from it is not deleted, but it will lose the link.`
      }
    />
  );
}
