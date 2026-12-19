import { StatusBadge } from "@/components/ui/Badge";
import { PageHeader } from "@/components/ui/DataTable";
import { EmptyState, ErrorPanel, LoadingPanel, ProgressBar } from "@/components/ui/Feedback";
import { useEngagements } from "@/features/portal/hooks";
import { formatDate } from "@/lib/format";
import type { EngagementMilestone, MilestoneStatus } from "@/types/api";

const MILESTONE_DOT: Record<MilestoneStatus, string> = {
  completed: "bg-emerald-500",
  in_progress: "bg-action-500",
  blocked: "bg-red-500",
  pending: "bg-navy-200",
};

export function PortalEngagements() {
  const { data, isPending, isError, refetch } = useEngagements();

  if (isPending) return <LoadingPanel label="Loading engagements…" />;
  if (isError) return <ErrorPanel message="We could not load your engagements." onRetry={refetch} />;

  return (
    <>
      <PageHeader
        title="Engagements"
        description="Live consulting milestones, updated by your ORA team as work progresses."
      />
      {data.length === 0 ? (
        <EmptyState
          title="No engagements yet"
          description="An engagement is created once a proposal has been accepted and a contract signed."
        />
      ) : (
        <div className="space-y-6">
          {data.map((engagement) => (
            <article key={engagement.uuid} className="rounded-card border border-navy-100 bg-white shadow-sm">
              <div className="border-b border-navy-100 p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="ora-heading text-lg">{engagement.title}</h2>
                    <p className="mt-1 text-xs text-steel-500">
                      {engagement.reference}
                      {engagement.lead_consultant_name &&
                        ` · Lead: ${engagement.lead_consultant_name}`}
                    </p>
                  </div>
                  <StatusBadge status={engagement.status} label={engagement.status_display} />
                </div>

                {engagement.summary && (
                  <p className="mt-4 text-sm leading-relaxed text-steel-600">{engagement.summary}</p>
                )}

                <div className="mt-5">
                  <div className="mb-2 flex items-baseline justify-between text-sm">
                    <span className="font-medium text-navy-800">
                      {engagement.progress_percent}% complete
                    </span>
                    <span className="text-steel-500">
                      Target: {formatDate(engagement.target_end_date)}
                    </span>
                  </div>
                  <ProgressBar
                    value={engagement.progress_percent}
                    label={`${engagement.title} progress`}
                  />
                </div>
              </div>

              <div className="p-6">
                <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-steel-500">
                  Milestones
                </h3>
                {engagement.milestones.length === 0 ? (
                  <p className="mt-3 text-sm text-steel-500">
                    Milestones will appear here once the plan is confirmed.
                  </p>
                ) : (
                  <ol className="mt-4 space-y-4">
                    {engagement.milestones.map((milestone) => (
                      <MilestoneRow key={milestone.uuid} milestone={milestone} />
                    ))}
                  </ol>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}

function MilestoneRow({ milestone }: { milestone: EngagementMilestone }) {
  return (
    <li className="flex gap-4">
      <span
        aria-hidden="true"
        className={`mt-1.5 size-2.5 shrink-0 rounded-full ${MILESTONE_DOT[milestone.status]}`}
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-sm font-medium text-navy-900">{milestone.name}</p>
          <StatusBadge status={milestone.status} label={milestone.status_display} />
        </div>
        {milestone.client_visible_note && (
          <p className="mt-1 text-sm text-steel-600">{milestone.client_visible_note}</p>
        )}
        {milestone.due_date && (
          <p className="mt-1 text-xs text-steel-500">Due {formatDate(milestone.due_date)}</p>
        )}
      </div>
    </li>
  );
}
