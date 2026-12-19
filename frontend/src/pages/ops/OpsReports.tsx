import { Badge, StatusBadge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { DataTable, PageHeader, type Column } from "@/components/ui/DataTable";
import { EmptyState, ErrorPanel, LoadingPanel } from "@/components/ui/Feedback";
import { useOpsReports, usePublishReport } from "@/features/ops/hooks";
import { formatDate, mediaUrl } from "@/lib/format";
import type { Report } from "@/types/api";

export function OpsReports() {
  const { data, isPending, isError, refetch } = useOpsReports();
  const publish = usePublishReport();

  const columns: Array<Column<Report>> = [
    {
      key: "title",
      header: "Report",
      cell: (row) => (
        <>
          <p className="font-medium text-navy-900">{row.title}</p>
          <p className="mt-0.5 text-xs text-steel-500">
            {row.reference} · v{row.version} · {row.organisation_name}
          </p>
        </>
      ),
    },
    {
      key: "type",
      header: "Type",
      cell: (row) => <Badge tone="gold">{row.report_type_display}</Badge>,
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <StatusBadge status={row.status} label={row.status_display} />,
    },
    {
      key: "published",
      header: "Published",
      cell: (row) => <span className="text-sm text-steel-600">{formatDate(row.published_at)}</span>,
    },
    {
      key: "downloads",
      header: "Downloads",
      align: "right",
      cell: (row) => <span className="text-sm tabular-nums text-steel-600">{row.download_count}</span>,
    },
    {
      key: "action",
      header: "Action",
      align: "right",
      srOnlyHeader: true,
      cell: (row) => {
        const url = mediaUrl(row.document);
        return (
          <div className="flex items-center justify-end gap-3">
            {url && (
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                className="text-sm font-medium text-action-500 hover:text-action-600"
              >
                View
              </a>
            )}
            {row.status !== "published" && (
              <Button
                size="sm"
                disabled={publish.isPending || !row.document}
                onClick={() => publish.mutate(row.uuid)}
                title={row.document ? undefined : "Attach a document before publishing."}
              >
                Publish
              </Button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <>
      <PageHeader
        title="Reports"
        description="Publishing a report makes it immediately downloadable in the client's portal."
        actions={
          <ButtonLink to="/admin/reports" variant="dark">New Report</ButtonLink>
        }
      />
      {isPending && <LoadingPanel label="Loading reports…" />}
      {isError && <ErrorPanel message="We could not load reports." onRetry={refetch} />}
      {data?.length === 0 && (
        <EmptyState title="No reports yet" description="Upload a deliverable to begin." />
      )}
      {!!data?.length && (
        <DataTable columns={columns} rows={data} rowKey={(row) => row.uuid} caption="Reports" />
      )}
    </>
  );
}
