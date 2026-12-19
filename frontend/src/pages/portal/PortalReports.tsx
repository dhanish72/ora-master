import { useState } from "react";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/DataTable";
import { EmptyState, ErrorPanel, FormError, LoadingPanel } from "@/components/ui/Feedback";
import { useCreateShareLink, useReports } from "@/features/portal/hooks";
import { api, errorMessage } from "@/lib/api";
import { formatDate, mediaUrl } from "@/lib/format";
import type { Report } from "@/types/api";

export function PortalReports() {
  const { data, isPending, isError, refetch } = useReports();

  if (isPending) return <LoadingPanel label="Loading reports…" />;
  if (isError) return <ErrorPanel message="We could not load your reports." onRetry={refetch} />;

  return (
    <>
      <PageHeader
        title="Reports"
        description="Download final advisory reports, and create verified links to share them."
      />
      {data.length === 0 ? (
        <EmptyState
          title="No reports published yet"
          description="Reports appear here the moment your ORA team publishes them."
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {data.map((report) => (
            <ReportCard key={report.uuid} report={report} />
          ))}
        </div>
      )}
    </>
  );
}

function ReportCard({ report }: { report: Report }) {
  const share = useCreateShareLink();
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const documentUrl = mediaUrl(report.document);

  const handleDownload = () => {
    void api.post(`/reports/reports/${report.uuid}/register_download/`).catch(() => {
      /* The audit count is best-effort; never block the download. */
    });
  };

  const handleShare = () => {
    setError(null);
    share.mutate(
      { report: report.uuid, label: "Shared from the client portal" },
      {
        onSuccess: (data) => setShareUrl(data.share_url),
        onError: (err) => setError(errorMessage(err, "We could not create a share link.")),
      },
    );
  };

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Copy failed — select the link and copy it manually.");
    }
  };

  return (
    <article className="flex flex-col rounded-card border border-navy-100 bg-white p-6 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="ora-heading text-base">{report.title}</h2>
          <p className="mt-1 text-xs text-steel-500">
            {report.reference} · v{report.version}
            {report.engagement_reference && ` · ${report.engagement_reference}`}
          </p>
        </div>
        <Badge tone="gold">{report.report_type_display}</Badge>
      </div>

      {report.summary && (
        <p className="mt-3 text-sm leading-relaxed text-steel-600">{report.summary}</p>
      )}

      <p className="mt-4 text-xs text-steel-500">
        Published {formatDate(report.published_at)}
        {report.authored_by_name && ` · ${report.authored_by_name}`}
      </p>

      <div className="flex-1" />

      <FormError message={error} />

      <div className="mt-5 flex flex-wrap gap-3">
        {documentUrl && (
          <a
            href={documentUrl}
            target="_blank"
            rel="noreferrer"
            onClick={handleDownload}
            className="inline-flex h-9 items-center rounded-lg bg-action-500 px-3.5 text-sm font-semibold text-white hover:bg-action-600"
          >
            Download PDF
          </a>
        )}
        <Button variant="secondary" size="sm" onClick={handleShare} disabled={share.isPending}>
          {share.isPending ? "Creating…" : "Create Share Link"}
        </Button>
      </div>

      {shareUrl && (
        <div className="mt-4 rounded-lg border border-navy-100 bg-navy-50/70 p-3">
          <p className="text-xs font-medium text-steel-500">Verified share link</p>
          <div className="mt-1.5 flex items-center gap-2">
            <input
              readOnly
              value={shareUrl}
              onFocus={(event) => event.currentTarget.select()}
              className="min-w-0 flex-1 rounded border border-navy-200 bg-white px-2.5 py-1.5 text-xs text-navy-800"
              aria-label="Share link"
            />
            <Button size="sm" variant="secondary" onClick={() => void handleCopy()}>
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>
        </div>
      )}
    </article>
  );
}
