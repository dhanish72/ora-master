import { Link } from "react-router-dom";

import { StatTile } from "@/components/ui/DataTable";
import { ErrorPanel, LoadingPanel } from "@/components/ui/Feedback";
import { useOperationsOverview } from "@/features/ops/hooks";
import { formatCurrency } from "@/lib/format";

const LABELS: Record<string, string> = {
  new: "New",
  contacted: "Contacted",
  qualified: "Qualified",
  consultation: "Consultation",
  proposal: "Proposal Sent",
  won: "Won",
  lost: "Lost",
  not_started: "Not Started",
  in_progress: "In Progress",
  on_hold: "On Hold",
  completed: "Completed",
  cancelled: "Cancelled",
};

export function OpsOverview() {
  const { data, isPending, isError, refetch } = useOperationsOverview();

  if (isPending) return <LoadingPanel label="Loading operations data…" />;
  if (isError) return <ErrorPanel message="We could not load the operations overview." onRetry={refetch} />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="ora-heading text-2xl">ORA Internal Operations Console</h1>
        <p className="mt-1.5 text-sm text-steel-600">For ORA managers and consultants.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatTile label="Total Leads" value={data.total_leads} hint={`${data.open_leads} open`} />
        <StatTile label="Client Orgs" value={data.client_organisations} />
        <StatTile label="Proposals Out" value={data.proposals_awaiting_response} hint="awaiting response" />
        <StatTile label="Active Projects" value={data.active_engagements} />
        <StatTile label="Revenue" value={formatCurrency(data.revenue_collected)} hint="collected" />
        <StatTile label="Reports" value={data.published_reports} hint="published" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <BreakdownCard title="Lead pipeline" rows={data.leads_by_status} />
        <BreakdownCard title="Engagements by status" rows={data.engagements_by_status} />
      </div>

      <div className="rounded-card border border-navy-100 bg-white p-6 shadow-sm">
        <h2 className="ora-heading text-lg">Outstanding fees</h2>
        <p className="mt-2 text-3xl font-semibold tabular-nums text-navy-900">
          {formatCurrency(data.revenue_outstanding)}
        </p>
        <p className="mt-1 text-sm text-steel-500">Across all unpaid and partially paid invoices.</p>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {[
          { to: "/ops/services", title: "Service Setup", body: "Add, configure and publish advisory services." },
          { to: "/ops/leads", title: "Client Pipeline", body: "Work leads through to proposal and contract." },
          { to: "/ops/reports", title: "Delivery & Reports", body: "Update milestones and publish final reports." },
        ].map((card) => (
          <Link key={card.to} to={card.to} className="ora-card">
            <h3 className="ora-heading text-base">{card.title}</h3>
            <p className="mt-1.5 text-sm text-steel-600">{card.body}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

function BreakdownCard({
  title,
  rows,
}: {
  title: string;
  rows: Array<{ status: string; count: number }>;
}) {
  const total = rows.reduce((sum, row) => sum + row.count, 0);

  return (
    <div className="rounded-card border border-navy-100 bg-white p-6 shadow-sm">
      <h2 className="ora-heading text-lg">{title}</h2>
      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-steel-500">Nothing recorded yet.</p>
      ) : (
        <ul className="mt-5 space-y-3.5">
          {rows.map((row) => (
            <li key={row.status}>
              <div className="flex items-baseline justify-between text-sm">
                <span className="text-steel-700">{LABELS[row.status] ?? row.status}</span>
                <span className="font-semibold tabular-nums text-navy-900">{row.count}</span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-navy-100">
                <div
                  className="h-full rounded-full bg-action-500"
                  style={{ width: `${total ? (row.count / total) * 100 : 0}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
