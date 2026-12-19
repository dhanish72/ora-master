import { StatusBadge } from "@/components/ui/Badge";
import { DataTable, PageHeader, StatTile, type Column } from "@/components/ui/DataTable";
import { EmptyState, ErrorPanel, LoadingPanel } from "@/components/ui/Feedback";
import { useInvoices } from "@/features/portal/hooks";
import { formatCurrency, formatDate } from "@/lib/format";
import type { Invoice } from "@/types/api";

export function PortalInvoices() {
  const { data, isPending, isError, refetch } = useInvoices();

  if (isPending) return <LoadingPanel label="Loading payments…" />;
  if (isError) return <ErrorPanel message="We could not load your payments." onRetry={refetch} />;

  const outstanding = data.reduce(
    (sum, invoice) => sum + Number.parseFloat(invoice.balance_due || "0"),
    0,
  );
  const paid = data.reduce(
    (sum, invoice) => sum + Number.parseFloat(invoice.amount_paid || "0"),
    0,
  );

  const columns: Array<Column<Invoice>> = [
    {
      key: "description",
      header: "Description",
      cell: (row) => (
        <>
          <p className="font-medium text-navy-900">{row.description}</p>
          <p className="mt-0.5 text-xs text-steel-500">{row.reference}</p>
        </>
      ),
    },
    { key: "issued", header: "Issued", cell: (row) => <span className="text-sm text-steel-600">{formatDate(row.issue_date)}</span> },
    { key: "due", header: "Due", cell: (row) => <span className="text-sm text-steel-600">{formatDate(row.due_date)}</span> },
    {
      key: "status",
      header: "Status",
      cell: (row) => <StatusBadge status={row.status} label={row.status_display} />,
    },
    {
      key: "total",
      header: "Total",
      align: "right",
      cell: (row) => (
        <span className="text-sm font-medium tabular-nums text-navy-900">
          {formatCurrency(row.total_amount, row.currency)}
        </span>
      ),
    },
    {
      key: "balance",
      header: "Balance",
      align: "right",
      cell: (row) => (
        <span className="text-sm font-medium tabular-nums text-steel-700">
          {formatCurrency(row.balance_due, row.currency)}
        </span>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Payments" description="Fee milestones raised against your engagements." />
      {data.length === 0 ? (
        <EmptyState title="No invoices yet" description="Invoices appear here as engagement fee milestones are reached." />
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <StatTile label="Invoices" value={data.length} />
            <StatTile label="Paid to Date" value={formatCurrency(paid)} />
            <StatTile label="Outstanding" value={formatCurrency(outstanding)} />
          </div>
          <DataTable columns={columns} rows={data} rowKey={(row) => row.uuid} caption="Your invoices" />
        </>
      )}
    </>
  );
}
