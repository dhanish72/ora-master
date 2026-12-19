import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { DataTable, PageHeader, type Column } from "@/components/ui/DataTable";
import { EmptyState, ErrorPanel, LoadingPanel } from "@/components/ui/Feedback";
import { useOpsServices, useToggleServicePublished } from "@/features/ops/hooks";
import { useAuth } from "@/features/auth/AuthContext";
import type { Service } from "@/types/api";

export function OpsServices() {
  const { user } = useAuth();
  const { data, isPending, isError, refetch } = useOpsServices();
  const toggle = useToggleServicePublished();
  const canPublish = user?.is_ora_manager ?? false;

  const columns: Array<Column<Service>> = [
    {
      key: "title",
      header: "Service",
      cell: (row) => (
        <>
          <p className="font-medium text-navy-900">{row.title}</p>
          <p className="mt-0.5 max-w-md text-xs text-steel-500">{row.summary}</p>
        </>
      ),
    },
    {
      key: "area",
      header: "Practice Area",
      cell: (row) => <span className="text-sm text-steel-700">{row.practice_area.name}</span>,
    },
    {
      key: "model",
      header: "Model",
      cell: (row) => <Badge tone="neutral">{row.engagement_model_display}</Badge>,
    },
    {
      key: "timeline",
      header: "Timeline",
      cell: (row) => <span className="text-sm text-steel-600">{row.typical_timeline || "—"}</span>,
    },
    {
      key: "milestones",
      header: "Milestones",
      align: "right",
      cell: (row) => (
        <span className="text-sm tabular-nums text-steel-600">{row.milestones.length}</span>
      ),
    },
    {
      key: "published",
      header: "Visibility",
      align: "right",
      cell: (row) => (
        <div className="flex items-center justify-end gap-3">
          <Badge tone={row.is_published ? "success" : "neutral"}>
            {row.is_published ? "Public" : "Draft"}
          </Badge>
          {canPublish && (
            <Button
              size="sm"
              variant="secondary"
              disabled={toggle.isPending}
              onClick={() => toggle.mutate({ slug: row.slug, isPublished: !row.is_published })}
            >
              {row.is_published ? "Unpublish" : "Publish"}
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Service Setup"
        description="Add, configure and publish the advisory offerings shown on the public site."
        actions={
          <ButtonLink to="/admin/services" variant="dark">New Service</ButtonLink>
        }
      />

      {!canPublish && (
        <p className="mb-5 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Publishing is restricted to ORA managers. You can review the catalogue here.
        </p>
      )}

      {isPending && <LoadingPanel label="Loading services…" />}
      {isError && <ErrorPanel message="We could not load the service catalogue." onRetry={refetch} />}
      {data?.length === 0 && (
        <EmptyState
          title="No services configured"
          description="Run the seed command, or add one from the admin console."
        />
      )}
      {!!data?.length && (
        <DataTable columns={columns} rows={data} rowKey={(row) => row.uuid} caption="Advisory services" />
      )}
    </>
  );
}
