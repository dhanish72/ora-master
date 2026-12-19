import { StatusBadge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { DataTable, PageHeader, type Column } from "@/components/ui/DataTable";
import { EmptyState, ErrorPanel, LoadingPanel } from "@/components/ui/Feedback";
import { useOpsConsultations, useOpsProposals, useSendProposal } from "@/features/ops/hooks";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";
import type { Consultation, Proposal } from "@/types/api";

export function OpsPipeline() {
  const consultations = useOpsConsultations();
  const proposals = useOpsProposals();
  const send = useSendProposal();

  const consultationColumns: Array<Column<Consultation>> = [
    {
      key: "subject",
      header: "Subject",
      cell: (row) => (
        <>
          <p className="font-medium text-navy-900">{row.subject}</p>
          <p className="mt-0.5 text-xs text-steel-500">{row.organisation_name}</p>
        </>
      ),
    },
    {
      key: "scheduled",
      header: "Scheduled",
      cell: (row) => (
        <span className="text-sm text-steel-600">
          {row.scheduled_for ? formatDateTime(row.scheduled_for) : "Not scheduled"}
        </span>
      ),
    },
    {
      key: "consultant",
      header: "Consultant",
      cell: (row) => <span className="text-sm text-steel-600">{row.consultant_name ?? "Unassigned"}</span>,
    },
    {
      key: "status",
      header: "Status",
      align: "right",
      cell: (row) => <StatusBadge status={row.status} label={row.status_display} />,
    },
  ];

  const proposalColumns: Array<Column<Proposal>> = [
    {
      key: "title",
      header: "Proposal",
      cell: (row) => (
        <>
          <p className="font-medium text-navy-900">{row.title}</p>
          <p className="mt-0.5 text-xs text-steel-500">
            {row.reference} · {row.organisation_name}
          </p>
        </>
      ),
    },
    {
      key: "fee",
      header: "Fee",
      align: "right",
      cell: (row) => (
        <span className="text-sm font-medium tabular-nums text-navy-900">
          {formatCurrency(row.fee_amount, row.currency)}
        </span>
      ),
    },
    {
      key: "sent",
      header: "Sent",
      cell: (row) => <span className="text-sm text-steel-600">{formatDate(row.sent_at)}</span>,
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <StatusBadge status={row.status} label={row.status_display} />,
    },
    {
      key: "action",
      header: "Action",
      align: "right",
      srOnlyHeader: true,
      cell: (row) =>
        row.status === "draft" ? (
          <Button size="sm" disabled={send.isPending} onClick={() => send.mutate(row.uuid)}>
            Send to Client
          </Button>
        ) : (
          <span className="text-sm text-steel-400">—</span>
        ),
    },
  ];

  return (
    <div className="space-y-10">
      <section>
        <PageHeader
          title="Consultations"
          description="Requests from clients and scheduled executive sessions."
          actions={
            <ButtonLink to="/admin/consultations" variant="dark">Schedule Consultation</ButtonLink>
          }
        />
        {consultations.isPending && <LoadingPanel label="Loading consultations…" />}
        {consultations.isError && (
          <ErrorPanel message="We could not load consultations." onRetry={consultations.refetch} />
        )}
        {consultations.data?.length === 0 && <EmptyState title="No consultations recorded" />}
        {!!consultations.data?.length && (
          <DataTable
            columns={consultationColumns}
            rows={consultations.data}
            rowKey={(row) => row.uuid}
            caption="Consultations"
          />
        )}
      </section>

      <section>
        <PageHeader
          title="Proposals"
          description="Drafts stay internal until you send them to the client."
          actions={
            <ButtonLink to="/admin/proposals" variant="dark">New Proposal</ButtonLink>
          }
        />
        {proposals.isPending && <LoadingPanel label="Loading proposals…" />}
        {proposals.isError && (
          <ErrorPanel message="We could not load proposals." onRetry={proposals.refetch} />
        )}
        {proposals.data?.length === 0 && <EmptyState title="No proposals yet" />}
        {!!proposals.data?.length && (
          <DataTable
            columns={proposalColumns}
            rows={proposals.data}
            rowKey={(row) => row.uuid}
            caption="Proposals"
          />
        )}
      </section>
    </div>
  );
}
