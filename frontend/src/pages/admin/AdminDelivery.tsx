import { StatusBadge } from "@/components/ui/Badge";
import type { Column } from "@/components/ui/DataTable";
import { ProgressBar } from "@/components/ui/Feedback";
import { AdminScreen, type RowAction } from "@/features/admin/AdminScreen";
import { useAdminAction } from "@/features/admin/crud";
import {
  contractFields,
  contractResource,
  engagementFields,
  engagementMilestoneFields,
  engagementMilestoneResource,
  engagementResource,
  invoiceFields,
  invoiceResource,
} from "@/features/admin/registry";
import { formatCurrency, formatDate, mediaUrl } from "@/lib/format";
import type { Contract, Engagement, EngagementMilestone, Invoice } from "@/types/api";

function DocumentLink({ path, label }: { path: string | null; label: string }) {
  const href = mediaUrl(path);
  if (!href) return <span className="text-xs text-steel-400">{label}: —</span>;
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="block text-xs font-semibold text-action-500 hover:text-action-600"
    >
      {label}
    </a>
  );
}

export function AdminContracts() {
  const columns: Array<Column<Contract>> = [
    {
      key: "title",
      header: "Contract",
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
      key: "value",
      header: "Value",
      align: "right",
      cell: (row) => (
        <span className="text-sm tabular-nums text-steel-700">
          {formatCurrency(row.contract_value, row.currency)}
        </span>
      ),
    },
    {
      key: "term",
      header: "Term",
      cell: (row) => (
        <span className="text-xs text-steel-600">
          {formatDate(row.start_date)} → {formatDate(row.end_date)}
        </span>
      ),
    },
    {
      key: "signed",
      header: "Signature",
      cell: (row) => (
        <span className="text-xs text-steel-600">
          {row.signed_at ? `${row.signed_by_name || "Signed"} · ${formatDate(row.signed_at)}` : "Unsigned"}
        </span>
      ),
    },
    {
      key: "docs",
      header: "Documents",
      align: "right",
      cell: (row) => (
        <div className="space-y-0.5">
          <DocumentLink path={row.unsigned_document} label="Unsigned" />
          <DocumentLink path={row.signed_document} label="Signed" />
        </div>
      ),
    },
  ];

  return (
    <AdminScreen
      resource={contractResource}
      fields={contractFields}
      columns={columns}
      title="Contracts"
      singular="Contract"
      description="Agreements between ORA and a client. Set a contract to Awaiting signature to let the client upload their signed copy."
      searchKeys={["title", "reference", "organisation_name"]}
      currentFileName={(row) => row.unsigned_document?.split("/").pop() ?? null}
      deleteWarning={(row) =>
        `${row.reference} will be removed along with its uploaded agreements. Engagements and invoices that reference it keep their own records.`
      }
    />
  );
}

export function AdminEngagements() {
  const seed = useAdminAction(engagementResource, "seed_milestones");

  const columns: Array<Column<Engagement>> = [
    {
      key: "title",
      header: "Engagement",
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
    { key: "lead", header: "Lead", cell: (row) => <span className="text-sm text-steel-600">{row.lead_consultant_name ?? "Unassigned"}</span> },
    {
      key: "progress",
      header: "Progress",
      cell: (row) => (
        <div className="w-32">
          <ProgressBar value={row.progress_percent} label={`${row.title} progress`} />
          <p className="mt-1 text-xs tabular-nums text-steel-500">
            {row.progress_percent}% · {row.milestones.length} milestone
            {row.milestones.length === 1 ? "" : "s"}
          </p>
        </div>
      ),
    },
    {
      key: "dates",
      header: "Dates",
      align: "right",
      cell: (row) => (
        <span className="text-xs text-steel-600">
          {formatDate(row.start_date)} → {formatDate(row.actual_end_date ?? row.target_end_date)}
        </span>
      ),
    },
  ];

  const actions: Array<RowAction<Engagement>> = [
    {
      label: "Seed milestones",
      // The API rejects a second seed and requires a linked service, so the
      // button only appears when the call can actually succeed.
      when: (row) => row.milestones.length === 0 && row.service !== null,
      pending: seed.isPending,
      run: (row) => seed.mutate({ id: row.uuid }),
    },
  ];

  return (
    <AdminScreen
      resource={engagementResource}
      fields={engagementFields}
      columns={columns}
      title="Engagements"
      singular="Engagement"
      description="Live delivery. Link a service, then seed its template milestones to build the client's timeline."
      searchKeys={["title", "reference", "organisation_name", "summary"]}
      rowActions={actions}
      deleteWarning={(row) => `${row.reference} and its ${row.milestones.length} milestones will be removed.`}
    />
  );
}

export function AdminMilestones() {
  const columns: Array<Column<EngagementMilestone>> = [
    {
      key: "name",
      header: "Milestone",
      cell: (row) => (
        <>
          <p className="font-medium text-navy-900">{row.name}</p>
          {row.description && <p className="mt-0.5 max-w-lg text-xs text-steel-500">{row.description}</p>}
        </>
      ),
    },
    { key: "status", header: "Status", cell: (row) => <StatusBadge status={row.status} label={row.status_display} /> },
    { key: "order", header: "Order", align: "right", cell: (row) => <span className="tabular-nums text-steel-600">{row.display_order}</span> },
    { key: "due", header: "Due", align: "right", cell: (row) => <span className="text-sm text-steel-600">{formatDate(row.due_date)}</span> },
    {
      key: "done",
      header: "Completed",
      align: "right",
      cell: (row) => <span className="text-sm text-steel-600">{formatDate(row.completed_at)}</span>,
    },
    {
      key: "note",
      header: "Client note",
      cell: (row) => (
        <span className="max-w-xs text-xs text-steel-600">{row.client_visible_note || "—"}</span>
      ),
    },
  ];

  return (
    <AdminScreen
      resource={engagementMilestoneResource}
      fields={engagementMilestoneFields}
      columns={columns}
      title="Engagement milestones"
      singular="Milestone"
      description="The stages a client watches on their portal timeline. Marking one complete moves the engagement's progress bar."
      searchKeys={["name", "description", "client_visible_note"]}
    />
  );
}

export function AdminInvoices() {
  const columns: Array<Column<Invoice>> = [
    {
      key: "ref",
      header: "Invoice",
      cell: (row) => (
        <>
          <p className="font-medium text-navy-900">{row.description}</p>
          <p className="mt-0.5 text-xs text-steel-500">
            {row.reference} · {row.organisation_name}
          </p>
        </>
      ),
    },
    { key: "status", header: "Status", cell: (row) => <StatusBadge status={row.status} label={row.status_display} /> },
    {
      key: "total",
      header: "Total",
      align: "right",
      cell: (row) => (
        <span className="text-sm tabular-nums text-steel-700">
          {formatCurrency(row.total_amount, row.currency)}
        </span>
      ),
    },
    {
      key: "paid",
      header: "Received",
      align: "right",
      cell: (row) => (
        <span className="text-sm tabular-nums text-steel-700">
          {formatCurrency(row.amount_paid, row.currency)}
        </span>
      ),
    },
    {
      key: "balance",
      header: "Balance",
      align: "right",
      cell: (row) => {
        const outstanding = Number.parseFloat(row.balance_due) > 0;
        return (
          <span
            className={
              outstanding
                ? "text-sm font-semibold tabular-nums text-red-700"
                : "text-sm tabular-nums text-steel-600"
            }
          >
            {formatCurrency(row.balance_due, row.currency)}
          </span>
        );
      },
    },
    {
      key: "dates",
      header: "Issued / due",
      align: "right",
      cell: (row) => (
        <span className="text-xs text-steel-600">
          {formatDate(row.issue_date)} → {formatDate(row.due_date)}
        </span>
      ),
    },
  ];

  return (
    <AdminScreen
      resource={invoiceResource}
      fields={invoiceFields}
      columns={columns}
      title="Invoices"
      singular="Invoice"
      description="Fees raised against a contract or engagement. Record a receipt by setting Amount received and the status."
      searchKeys={["reference", "description", "organisation_name"]}
      deleteWarning={(row) =>
        `${row.reference} will be removed and the revenue tiles on the operations overview will change. Set it to Cancelled instead if it was raised in error.`
      }
    />
  );
}
