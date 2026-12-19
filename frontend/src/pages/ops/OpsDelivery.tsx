import { StatusBadge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/DataTable";
import { EmptyState, ErrorPanel, LoadingPanel, ProgressBar } from "@/components/ui/Feedback";
import { useOpsEngagements, useUpdateMilestone } from "@/features/ops/hooks";
import { formatDate } from "@/lib/format";

const MILESTONE_STATUSES = [
  { value: "pending", label: "Pending" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
  { value: "blocked", label: "Blocked" },
];

export function OpsDelivery() {
  const { data, isPending, isError, refetch } = useOpsEngagements();
  const update = useUpdateMilestone();

  return (
    <>
      <PageHeader
        title="Engagements"
        description="Move milestones forward — clients see each change in their portal immediately."
        actions={
          <ButtonLink to="/admin/engagements" variant="dark">New Engagement</ButtonLink>
        }
      />

      {isPending && <LoadingPanel label="Loading engagements…" />}
      {isError && <ErrorPanel message="We could not load engagements." onRetry={refetch} />}
      {data?.length === 0 && (
        <EmptyState
          title="No engagements yet"
          description="Create one from an accepted proposal, then seed its milestones from the service template."
        />
      )}

      {!!data?.length && (
        <div className="space-y-6">
          {data.map((engagement) => (
            <article key={engagement.uuid} className="rounded-card border border-navy-100 bg-white shadow-sm">
              <div className="border-b border-navy-100 p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="ora-heading text-lg">{engagement.title}</h2>
                    <p className="mt-1 text-xs text-steel-500">
                      {engagement.reference} · {engagement.organisation_name}
                      {engagement.lead_consultant_name && ` · ${engagement.lead_consultant_name}`}
                    </p>
                  </div>
                  <StatusBadge status={engagement.status} label={engagement.status_display} />
                </div>
                <div className="mt-5">
                  <div className="mb-2 flex items-baseline justify-between text-sm">
                    <span className="font-medium text-navy-800">{engagement.progress_percent}% complete</span>
                    <span className="text-steel-500">Target: {formatDate(engagement.target_end_date)}</span>
                  </div>
                  <ProgressBar value={engagement.progress_percent} label={`${engagement.title} progress`} />
                </div>
              </div>

              <div className="p-6">
                {engagement.milestones.length === 0 ? (
                  <p className="text-sm text-steel-500">
                    No milestones yet. Use the engagement's “seed milestones” action to copy them
                    from the linked service.
                  </p>
                ) : (
                  <ul className="divide-y divide-navy-100">
                    {engagement.milestones.map((milestone) => (
                      <li
                        key={milestone.uuid}
                        className="flex flex-wrap items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-navy-900">{milestone.name}</p>
                          {milestone.due_date && (
                            <p className="mt-0.5 text-xs text-steel-500">
                              Due {formatDate(milestone.due_date)}
                            </p>
                          )}
                        </div>
                        <select
                          value={milestone.status}
                          disabled={update.isPending}
                          onChange={(event) =>
                            update.mutate({ uuid: milestone.uuid, status: event.target.value })
                          }
                          aria-label={`Status for ${milestone.name}`}
                          className="rounded-lg border border-navy-200 bg-white px-2.5 py-1.5 text-sm
                                     focus:border-action-500 focus:ring-2 focus:ring-action-500/20 focus:outline-none"
                        >
                          {MILESTONE_STATUSES.map((status) => (
                            <option key={status.value} value={status.value}>
                              {status.label}
                            </option>
                          ))}
                        </select>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
