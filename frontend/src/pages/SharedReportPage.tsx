import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";

import { OraLockup } from "@/components/ui/Brand";
import { LoadingPanel } from "@/components/ui/Feedback";
import { api } from "@/lib/api";
import { formatDate, mediaUrl } from "@/lib/format";

interface SharedReport {
  reference: string;
  title: string;
  report_type_display: string;
  summary: string;
  version: number;
  published_at: string | null;
  organisation_name: string;
  document: string | null;
}

export function SharedReportPage() {
  const { token } = useParams<{ token: string }>();

  const { data, isPending, isError } = useQuery({
    queryKey: ["shared-report", token],
    queryFn: async () => {
      const { data } = await api.get<SharedReport>(`/reports/shared/${token}/`);
      return data;
    },
    retry: false,
    enabled: Boolean(token),
  });

  return (
    <div className="flex min-h-screen flex-col bg-navy-50/60">
      <div className="flex flex-1 items-center justify-center px-6 py-14">
        <div className="w-full max-w-xl">
          <Link to="/" className="block text-center" aria-label="Omni Risk Advisory, home">
            <OraLockup className="mx-auto w-44" />
          </Link>

          <div className="mt-8 rounded-card border border-navy-100 bg-white p-8 shadow-sm">
            {isPending && <LoadingPanel label="Verifying this link…" />}

            {isError && (
              <div className="py-6 text-center">
                <h1 className="ora-heading text-xl">This link is not available</h1>
                <p className="mt-2 text-sm text-steel-600">
                  It may have expired, reached its view limit, or been revoked by the client.
                  Please request a fresh link.
                </p>
              </div>
            )}

            {data && (
              <>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-action-500">
                  {data.report_type_display}
                </p>
                <h1 className="ora-heading mt-3 text-2xl">{data.title}</h1>
                <p className="mt-2 text-sm text-steel-500">
                  {data.reference} · v{data.version} · Prepared for {data.organisation_name}
                </p>

                {data.summary && (
                  <p className="mt-5 text-sm leading-relaxed text-steel-600">{data.summary}</p>
                )}

                <p className="mt-5 text-xs text-steel-500">
                  Published {formatDate(data.published_at)}
                </p>

                {mediaUrl(data.document) && (
                  <a
                    href={mediaUrl(data.document) ?? "#"}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-7 inline-flex h-11 w-full items-center justify-center rounded-lg
                               bg-action-500 px-5 text-sm font-semibold text-white hover:bg-action-600"
                  >
                    Download Report PDF
                  </a>
                )}

                <p className="mt-5 text-xs leading-relaxed text-steel-500">
                  This document was shared with you via a verified Omni Risk Advisory link. Access
                  is logged. Please treat its contents as confidential.
                </p>
              </>
            )}
          </div>

          <p className="mt-6 text-center text-sm">
            <Link to="/" className="text-steel-500 hover:text-navy-800">
              omniriskadvisory — Independent Insight. Unbiased Protection.
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
