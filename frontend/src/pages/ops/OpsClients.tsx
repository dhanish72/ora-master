import { Badge } from "@/components/ui/Badge";
import { DataTable, PageHeader, type Column } from "@/components/ui/DataTable";
import { EmptyState, ErrorPanel, LoadingPanel } from "@/components/ui/Feedback";
import { useOrganisations } from "@/features/ops/hooks";
import { formatDate } from "@/lib/format";
import type { Organisation } from "@/types/api";

export function OpsClients() {
  const { data, isPending, isError, refetch } = useOrganisations();

  const columns: Array<Column<Organisation>> = [
    {
      key: "name",
      header: "Organisation",
      cell: (row) => (
        <>
          <p className="font-medium text-navy-900">{row.name}</p>
          {row.legal_name && <p className="mt-0.5 text-xs text-steel-500">{row.legal_name}</p>}
        </>
      ),
    },
    {
      key: "type",
      header: "Type",
      cell: (row) => <Badge tone="neutral">{row.organisation_type_display}</Badge>,
    },
    {
      key: "industry",
      header: "Industry",
      cell: (row) => <span className="text-sm text-steel-600">{row.industry || "—"}</span>,
    },
    {
      key: "location",
      header: "Location",
      cell: (row) => (
        <span className="text-sm text-steel-600">
          {[row.city, row.state, row.country].filter(Boolean).join(", ") || "—"}
        </span>
      ),
    },
    {
      key: "registered",
      header: "Registered",
      cell: (row) => <span className="text-sm text-steel-600">{formatDate(row.created_at)}</span>,
    },
    {
      key: "active",
      header: "Status",
      align: "right",
      cell: (row) => (
        <Badge tone={row.is_active ? "success" : "neutral"}>
          {row.is_active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Client Organisations"
        description="Every organisation registered through the portal."
      />
      {isPending && <LoadingPanel label="Loading organisations…" />}
      {isError && <ErrorPanel message="We could not load organisations." onRetry={refetch} />}
      {data?.length === 0 && <EmptyState title="No client organisations yet" />}
      {!!data?.length && (
        <DataTable columns={columns} rows={data} rowKey={(row) => row.uuid} caption="Client organisations" />
      )}
    </>
  );
}
