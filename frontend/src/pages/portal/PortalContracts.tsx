import { StatusBadge } from "@/components/ui/Badge";
import { DataTable, PageHeader, type Column } from "@/components/ui/DataTable";
import { EmptyState, ErrorPanel, LoadingPanel } from "@/components/ui/Feedback";
import { useContracts } from "@/features/portal/hooks";
import { formatCurrency, formatDate, mediaUrl } from "@/lib/format";
import type { Contract } from "@/types/api";

export function PortalContracts() {
  const { data, isPending, isError, refetch } = useContracts();

  if (isPending) return <LoadingPanel label="Loading contracts…" />;
  if (isError) return <ErrorPanel message="We could not load your contracts." onRetry={refetch} />;

  const columns: Array<Column<Contract>> = [
    {
      key: "title",
      header: "Agreement",
      cell: (row) => (
        <>
          <p className="font-medium text-navy-900">{row.title}</p>
          <p className="mt-0.5 text-xs text-steel-500">{row.reference}</p>
        </>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <StatusBadge status={row.status} label={row.status_display} />,
    },
    {
      key: "term",
      header: "Term",
      cell: (row) => (
        <span className="text-sm text-steel-600">
          {formatDate(row.start_date)} — {formatDate(row.end_date)}
        </span>
      ),
    },
    {
      key: "value",
      header: "Value",
      align: "right",
      cell: (row) => (
        <span className="text-sm font-medium tabular-nums text-navy-900">
          {formatCurrency(row.contract_value, row.currency)}
        </span>
      ),
    },
    {
      key: "documents",
      header: "Documents",
      align: "right",
      cell: (row) => <ContractDocuments contract={row} />,
    },
  ];

  return (
    <>
      <PageHeader
        title="Contracts"
        description="Download the agreement, and find your countersigned copy once it is on file."
      />
      {data.length === 0 ? (
        <EmptyState
          title="No contracts yet"
          description="A contract is issued once you accept a proposal."
        />
      ) : (
        <DataTable columns={columns} rows={data} rowKey={(row) => row.uuid} caption="Your contracts" />
      )}
    </>
  );
}

function ContractDocuments({ contract }: { contract: Contract }) {
  const unsigned = mediaUrl(contract.unsigned_document);
  const signed = mediaUrl(contract.signed_document);

  if (!unsigned && !signed) return <span className="text-sm text-steel-400">—</span>;

  return (
    <div className="flex flex-col items-end gap-1">
      {unsigned && (
        <a
          href={unsigned}
          target="_blank"
          rel="noreferrer"
          className="text-sm font-medium text-action-500 hover:text-action-600"
        >
          Agreement ↓
        </a>
      )}
      {signed && (
        <a
          href={signed}
          target="_blank"
          rel="noreferrer"
          className="text-sm font-medium text-emerald-600 hover:text-emerald-700"
        >
          Signed copy ↓
        </a>
      )}
    </div>
  );
}
