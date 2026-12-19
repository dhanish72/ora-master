import { useState, type FormEvent } from "react";

import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/DataTable";
import { EmptyState, ErrorPanel, FormError, LoadingPanel } from "@/components/ui/Feedback";
import { useConsultations, useRequestConsultation } from "@/features/portal/hooks";
import { errorMessage } from "@/lib/api";
import { formatDateTime } from "@/lib/format";

export function PortalConsultations() {
  const { data, isPending, isError, refetch } = useConsultations();
  const request = useRequestConsultation();
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const form = new FormData(event.currentTarget);
    const element = event.currentTarget;
    request.mutate(
      {
        subject: String(form.get("subject") ?? ""),
        agenda: String(form.get("agenda") ?? ""),
      },
      {
        onSuccess: () => {
          element.reset();
          setShowForm(false);
        },
        onError: (err) => setError(errorMessage(err, "We could not submit your request.")),
      },
    );
  };

  return (
    <>
      <PageHeader
        title="Consultations"
        description="Request an executive consultation, and track the ones already scheduled."
        actions={
          <Button onClick={() => setShowForm((value) => !value)} variant={showForm ? "secondary" : "primary"}>
            {showForm ? "Cancel" : "Request a Consultation"}
          </Button>
        }
      />

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mb-8 rounded-card border border-navy-100 bg-white p-6 shadow-sm"
        >
          <FormError message={error} />
          <div className="space-y-4">
            <div>
              <label htmlFor="subject" className="ora-label">
                Subject <span className="text-red-600">*</span>
              </label>
              <input id="subject" name="subject" required className="ora-input" />
            </div>
            <div>
              <label htmlFor="agenda" className="ora-label">
                What should we cover?
              </label>
              <textarea id="agenda" name="agenda" rows={4} className="ora-input resize-y" />
            </div>
          </div>
          <Button type="submit" className="mt-5" disabled={request.isPending}>
            {request.isPending ? "Submitting…" : "Submit Request"}
          </Button>
        </form>
      )}

      {isPending && <LoadingPanel label="Loading consultations…" />}
      {isError && <ErrorPanel message="We could not load your consultations." onRetry={refetch} />}
      {data?.length === 0 && (
        <EmptyState
          title="No consultations yet"
          description="Request one above and an ORA advisor will propose a time."
        />
      )}

      {!!data?.length && (
        <div className="space-y-4">
          {data.map((consultation) => (
            <article
              key={consultation.uuid}
              className="rounded-card border border-navy-100 bg-white p-6 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="ora-heading text-base">{consultation.subject}</h2>
                  <p className="mt-1 text-xs text-steel-500">
                    {consultation.scheduled_for
                      ? formatDateTime(consultation.scheduled_for)
                      : "Awaiting a scheduled time"}
                    {consultation.consultant_name && ` · ${consultation.consultant_name}`}
                  </p>
                </div>
                <StatusBadge status={consultation.status} label={consultation.status_display} />
              </div>

              {consultation.agenda && (
                <p className="mt-3 text-sm leading-relaxed text-steel-600">{consultation.agenda}</p>
              )}

              {consultation.client_summary && (
                <div className="mt-4 rounded-lg border border-navy-100 bg-navy-50/60 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-steel-500">
                    Outcome
                  </p>
                  <p className="mt-1.5 text-sm text-steel-700">{consultation.client_summary}</p>
                </div>
              )}

              {consultation.meeting_link && consultation.status === "scheduled" && (
                <a
                  href={consultation.meeting_link}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-block text-sm font-semibold text-action-500 hover:text-action-600"
                >
                  Join meeting →
                </a>
              )}
            </article>
          ))}
        </div>
      )}
    </>
  );
}
