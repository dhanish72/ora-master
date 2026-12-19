import { StatusBadge } from "@/components/ui/Badge";
import type { Column } from "@/components/ui/DataTable";
import { AdminScreen, type RowAction } from "@/features/admin/AdminScreen";
import { useAdminAction } from "@/features/admin/crud";
import { reportFields, reportResource } from "@/features/admin/registry";
import { formatDate, mediaUrl } from "@/lib/format";
import type { Report } from "@/types/api";

export function AdminReports() {
  const publish = useAdminAction(reportResource, "publish");

  const columns: Array<Column<Report>> = [
    {
      key: "title",
      header: "Report",
      cell: (row) => (
        <>
          <p className="font-medium text-navy-900">{row.title}</p>
          <p className="mt-0.5 text-xs text-steel-500">
            {row.reference} · {row.organisation_name}
            {row.engagement_reference ? ` · ${row.engagement_reference}` : ""}
          </p>
        </>
      ),
    },
    { key: "type", header: "Type", cell: (row) => <span className="text-sm text-steel-700">{row.report_type_display}</span> },
    { key: "status", header: "Status", cell: (row) => <StatusBadge status={row.status} label={row.status_display} /> },
    { key: "version", header: "Version", align: "right", cell: (row) => <span className="tabular-nums text-steel-600">v{row.version}</span> },
    {
      key: "published",
      header: "Published",
      align: "right",
      cell: (row) => <span className="text-sm text-steel-600">{formatDate(row.published_at)}</span>,
    },
    {
      key: "downloads",
      header: "Downloads",
      align: "right",
      cell: (row) => <span className="tabular-nums text-steel-600">{row.download_count}</span>,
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
          <span className="text-sm text-amber-700">No file</span>
        );
      },
    },
  ];

  const actions: Array<RowAction<Report>> = [
    {
      label: "Publish",
      variant: "primary",
      // Publishing needs a document and refuses a second attempt, so the
      // button only shows where the API will accept it.
      when: (row) => row.status !== "published" && Boolean(row.document),
      pending: publish.isPending,
      run: (row) => publish.mutate({ id: row.uuid }),
    },
  ];

  return (
    <AdminScreen
      resource={reportResource}
      fields={reportFields}
      columns={columns}
      title="Reports"
      singular="Report"
      description="Deliverables for the client's document vault. Attach the file, then publish to release it."
      searchKeys={["title", "reference", "organisation_name", "summary"]}
      rowActions={actions}
      currentFileName={(row) => row.document?.split("/").pop() ?? null}
      deleteWarning={(row) =>
        `${row.reference} will be removed along with its file and any share links the client created. Archive it instead to keep the record.`
      }
    />
  );
}
