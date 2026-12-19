import { Link } from "react-router-dom";

import { StatTile } from "@/components/ui/DataTable";
import { ErrorPanel, LoadingPanel, ProgressBar } from "@/components/ui/Feedback";
import { useClientDashboard } from "@/features/portal/hooks";

export function PortalDashboard() {
  const { data, isPending, isError, refetch } = useClientDashboard();

  if (isPending) return <LoadingPanel label="Loading your workspace…" />;
  if (isError) return <ErrorPanel message="We could not load your workspace." onRetry={refetch} />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="ora-heading text-2xl">{data.organisation ?? "Your workspace"}</h1>
        <p className="mt-1.5 text-sm text-steel-600">Visible only to your organisation.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatTile label="Open Proposals" value={data.open_proposals} />
        <StatTile label="Active Contracts" value={data.active_contracts} />
        <StatTile label="Active Engagements" value={data.active_engagements} />
        <StatTile label="Reports Available" value={data.available_reports} />
        <StatTile label="Invoices Due" value={data.invoices_due} />
      </div>

      <section>
        <h2 className="ora-heading text-lg">Engagement progress</h2>
        {data.engagement_progress.length === 0 ? (
          <p className="mt-3 rounded-card border border-dashed border-navy-200 bg-white px-5 py-8 text-center text-sm text-steel-500">
            No engagements are under way yet. Once a proposal is accepted, milestones appear here in
            real time.
          </p>
        ) : (
          <ul className="mt-4 space-y-4">
            {data.engagement_progress.map((item) => (
              <li key={item.uuid} className="rounded-card border border-navy-100 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <Link
                    to="/portal/engagements"
                    className="text-base font-semibold text-navy-900 hover:text-action-500"
                  >
                    {item.title}
                  </Link>
                  <span className="text-sm font-medium tabular-nums text-steel-600">
                    {item.progress_percent}% complete
                  </span>
                </div>
                <p className="mt-1 text-xs text-steel-500">{item.reference}</p>
                <div className="mt-3">
                  <ProgressBar value={item.progress_percent} label={`${item.title} progress`} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="grid gap-5 md:grid-cols-3">
        {[
          { to: "/portal/proposals", title: "Proposals", body: "Review scope and accept or decline." },
          { to: "/portal/contracts", title: "Contracts", body: "Upload and download signed agreements." },
          { to: "/portal/reports", title: "Reports", body: "Download final PDFs and create share links." },
        ].map((card) => (
          <Link key={card.to} to={card.to} className="ora-card">
            <h3 className="ora-heading text-base">{card.title}</h3>
            <p className="mt-1.5 text-sm text-steel-600">{card.body}</p>
          </Link>
        ))}
      </section>
    </div>
  );
}
