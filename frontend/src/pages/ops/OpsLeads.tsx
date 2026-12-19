import { useState } from "react";

import { StatusBadge } from "@/components/ui/Badge";
import { DataTable, PageHeader, type Column } from "@/components/ui/DataTable";
import { EmptyState, ErrorPanel, LoadingPanel } from "@/components/ui/Feedback";
import { useLeads, useUpdateLeadStatus } from "@/features/ops/hooks";
import { formatDate } from "@/lib/format";
import type { Lead } from "@/types/api";

const STATUSES = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "qualified", label: "Qualified" },
  { value: "consultation", label: "Consultation Scheduled" },
  { value: "proposal", label: "Proposal Sent" },
  { value: "won", label: "Won" },
  { value: "lost", label: "Lost" },
];

export function OpsLeads() {
  const [filter, setFilter] = useState("");
  const { data, isPending, isError, refetch } = useLeads(filter || undefined);
  const update = useUpdateLeadStatus();

  const columns: Array<Column<Lead>> = [
    {
      key: "contact",
      header: "Contact",
      cell: (row) => (
        <>
          <p className="font-medium text-navy-900">{row.contact_name}</p>
          <p className="mt-0.5 text-xs text-steel-500">
            <a href={`mailto:${row.contact_email}`} className="hover:text-action-500">
              {row.contact_email}
            </a>
            {row.contact_phone && ` · ${row.contact_phone}`}
          </p>
        </>
      ),
    },
    {
      key: "company",
      header: "Organisation",
      cell: (row) => (
        <span className="text-sm text-steel-700">
          {row.organisation_name || row.company_name || "—"}
        </span>
      ),
    },
    {
      key: "interest",
      header: "Interest",
      cell: (row) => (
        <span className="text-sm text-steel-600">
          {row.service_title || row.practice_area_name || "—"}
        </span>
      ),
    },
    {
      key: "source",
      header: "Source",
      cell: (row) => <span className="text-sm text-steel-600">{row.source_display}</span>,
    },
    {
      key: "received",
      header: "Received",
      cell: (row) => <span className="text-sm text-steel-600">{formatDate(row.created_at)}</span>,
    },
    {
      key: "status",
      header: "Status",
      align: "right",
      cell: (row) => (
        <select
          value={row.status}
          onChange={(event) => update.mutate({ uuid: row.uuid, status: event.target.value })}
          disabled={update.isPending}
          aria-label={`Status for ${row.contact_name}`}
          className="rounded-lg border border-navy-200 bg-white px-2.5 py-1.5 text-sm text-navy-900
                     focus:border-action-500 focus:ring-2 focus:ring-action-500/20 focus:outline-none"
        >
          {STATUSES.map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </select>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Leads"
        description="Website enquiries and portal requests, from first contact to won or lost."
        actions={
          <label className="flex items-center gap-2 text-sm">
            <span className="text-steel-600">Status</span>
            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              className="rounded-lg border border-navy-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">All</option>
              {STATUSES.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </select>
          </label>
        }
      />

      {isPending && <LoadingPanel label="Loading leads…" />}
      {isError && <ErrorPanel message="We could not load the lead pipeline." onRetry={refetch} />}
      {data?.length === 0 && (
        <EmptyState
          title="No leads here"
          description="Enquiries submitted through the website contact form appear in this list."
        />
      )}
      {!!data?.length && (
        <>
          <DataTable columns={columns} rows={data} rowKey={(row) => row.uuid} caption="Lead pipeline" />
          <div className="mt-6 space-y-3">
            {data
              .filter((lead) => lead.message)
              .slice(0, 5)
              .map((lead) => (
                <details key={lead.uuid} className="rounded-card border border-navy-100 bg-white p-4">
                  <summary className="cursor-pointer text-sm font-medium text-navy-900">
                    Message from {lead.contact_name}{" "}
                    <StatusBadge status={lead.status} label={lead.status_display} />
                  </summary>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-steel-600">
                    {lead.message}
                  </p>
                </details>
              ))}
          </div>
        </>
      )}
    </>
  );
}
