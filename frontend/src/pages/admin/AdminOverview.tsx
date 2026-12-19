import { Link } from "react-router-dom";

import { PageHeader, StatTile } from "@/components/ui/DataTable";
import { ErrorPanel, LoadingPanel } from "@/components/ui/Feedback";
import { useOperationsOverview } from "@/features/ops/hooks";
import { formatCurrency } from "@/lib/format";

const SHORTCUTS: Array<{ to: string; label: string; note: string }> = [
  { to: "/admin/organisations", label: "Organisations", note: "Add a client company before anything else" },
  { to: "/admin/users", label: "Users", note: "Create staff and client sign-ins, reset passwords" },
  { to: "/admin/practice-areas", label: "Practice areas", note: "The six pillars on the public site" },
  { to: "/admin/services", label: "Services", note: "Offerings, deliverables and template milestones" },
  { to: "/admin/proposals", label: "Proposals", note: "Draft, attach a document, send to the portal" },
  { to: "/admin/contracts", label: "Contracts", note: "Agreements and signature tracking" },
  { to: "/admin/engagements", label: "Engagements", note: "Live delivery and the client timeline" },
  { to: "/admin/invoices", label: "Invoices", note: "Fees raised and receipts recorded" },
  { to: "/admin/reports", label: "Reports", note: "Upload and publish client deliverables" },
];

/** Landing page for the admin console: record counts and where to go next. */
export function AdminOverview() {
  const { data, isPending, isError, refetch } = useOperationsOverview();

  return (
    <>
      <PageHeader
        title="Admin console"
        description="Create and maintain every record behind the public site, the client portal and the operations dashboards."
      />

      {isPending && <LoadingPanel label="Loading counts…" />}
      {isError && <ErrorPanel message="We could not load the current counts." onRetry={refetch} />}

      {data && (
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile label="Client organisations" value={data.client_organisations} />
          <StatTile label="Open leads" value={data.open_leads} hint={`${data.total_leads} in total`} />
          <StatTile label="Active engagements" value={data.active_engagements} />
          <StatTile label="Published reports" value={data.published_reports} />
          <StatTile label="Proposals awaiting a reply" value={data.proposals_awaiting_response} />
          <StatTile label="Revenue collected" value={formatCurrency(data.revenue_collected)} />
          <StatTile label="Revenue outstanding" value={formatCurrency(data.revenue_outstanding)} />
        </div>
      )}

      <h2 className="ora-heading mb-3 text-lg">Record types</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {SHORTCUTS.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="ora-card block p-5 hover:border-action-500/40"
          >
            <p className="font-semibold text-navy-900">{item.label}</p>
            <p className="mt-1 text-sm text-steel-600">{item.note}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
