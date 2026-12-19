import { useState } from "react";

import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/DataTable";
import { EmptyState, ErrorPanel, FormError, LoadingPanel } from "@/components/ui/Feedback";
import { useProposalResponse, useProposals } from "@/features/portal/hooks";
import { errorMessage } from "@/lib/api";
import { formatCurrency, formatDate, mediaUrl } from "@/lib/format";
import type { Proposal } from "@/types/api";

export function PortalProposals() {
  const { data, isPending, isError, refetch } = useProposals();

  if (isPending) return <LoadingPanel label="Loading proposals…" />;
  if (isError) return <ErrorPanel message="We could not load your proposals." onRetry={refetch} />;

  return (
    <>
      <PageHeader
        title="Proposals"
        description="Review the scoped deliverables, then accept or decline."
      />
      {data.length === 0 ? (
        <EmptyState
          title="No proposals yet"
          description="After your executive consultation, ORA will send a scoped proposal here."
        />
      ) : (
        <div className="space-y-5">
          {data.map((proposal) => (
            <ProposalCard key={proposal.uuid} proposal={proposal} />
          ))}
        </div>
      )}
    </>
  );
}

function ProposalCard({ proposal }: { proposal: Proposal }) {
  const respond = useProposalResponse();
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const canRespond = proposal.status === "sent";
  const documentUrl = mediaUrl(proposal.document);

  const handle = (action: "accept" | "decline") => {
    setError(null);
    respond.mutate(
      { uuid: proposal.uuid, action, note },
      { onError: (err) => setError(errorMessage(err, "We could not record your response.")) },
    );
  };

  return (
    <article className="rounded-card border border-navy-100 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="ora-heading text-lg">{proposal.title}</h2>
          <p className="mt-1 text-xs text-steel-500">
            {proposal.reference}
            {proposal.sent_at && ` · Sent ${formatDate(proposal.sent_at)}`}
          </p>
        </div>
        <StatusBadge status={proposal.status} label={proposal.status_display} />
      </div>

      <p className="mt-4 text-sm leading-relaxed text-steel-600">{proposal.scope_summary}</p>

      {proposal.deliverables.length > 0 && (
        <div className="mt-5">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-steel-500">
            Deliverables
          </p>
          <ul className="mt-2.5 space-y-1.5">
            {proposal.deliverables.map((item) => (
              <li key={item} className="flex gap-2.5 text-sm text-steel-700">
                <span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rounded-full bg-action-500" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}

      <dl className="mt-6 grid gap-4 rounded-lg border border-navy-100 bg-navy-50/60 p-4 sm:grid-cols-3">
        <div>
          <dt className="text-xs text-steel-500">Professional Fee</dt>
          <dd className="mt-0.5 text-sm font-semibold text-navy-900">
            {formatCurrency(proposal.fee_amount, proposal.currency)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-steel-500">Estimated Duration</dt>
          <dd className="mt-0.5 text-sm font-semibold text-navy-900">
            {proposal.estimated_duration || "—"}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-steel-500">Valid Until</dt>
          <dd className="mt-0.5 text-sm font-semibold text-navy-900">
            {formatDate(proposal.valid_until)}
          </dd>
        </div>
      </dl>

      {proposal.fee_notes && (
        <p className="mt-3 text-xs text-steel-500">{proposal.fee_notes}</p>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {documentUrl && (
          <a
            href={documentUrl}
            target="_blank"
            rel="noreferrer"
            className="text-sm font-semibold text-action-500 hover:text-action-600"
          >
            Download proposal document ↓
          </a>
        )}
      </div>

      {canRespond && (
        <div className="mt-6 border-t border-navy-100 pt-5">
          <FormError message={error} />
          <label htmlFor={`note-${proposal.uuid}`} className="ora-label">
            Note to ORA (optional)
          </label>
          <textarea
            id={`note-${proposal.uuid}`}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={2}
            className="ora-input resize-y"
            placeholder="Anything you would like adjusted before we proceed?"
          />
          <div className="mt-4 flex flex-wrap gap-3">
            <Button onClick={() => handle("accept")} disabled={respond.isPending}>
              Accept Proposal
            </Button>
            <Button
              variant="secondary"
              onClick={() => handle("decline")}
              disabled={respond.isPending}
            >
              Decline
            </Button>
          </div>
        </div>
      )}

      {proposal.client_response_note && !canRespond && (
        <p className="mt-5 border-t border-navy-100 pt-4 text-sm text-steel-600">
          <span className="font-medium text-navy-800">Your note:</span>{" "}
          {proposal.client_response_note}
        </p>
      )}
    </article>
  );
}
