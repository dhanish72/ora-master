import { useSearchParams } from "react-router-dom";

import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState, ErrorPanel, LoadingPanel } from "@/components/ui/Feedback";
import { usePracticeAreas, useServices } from "@/features/public/hooks";
import { useAuth, homePathFor } from "@/features/auth/AuthContext";
import type { Service } from "@/types/api";

const ENGAGEMENT_MODELS = [
  { value: "retainership", label: "Retainership" },
  { value: "one_time", label: "One-Time Assignment" },
  { value: "custom", label: "Custom Engagement" },
];

export function ServicesPage() {
  const [params, setParams] = useSearchParams();
  const { user } = useAuth();

  const area = params.get("area") ?? "";
  const model = params.get("model") ?? "";

  const areasQuery = usePracticeAreas();
  const servicesQuery = useServices({ area: area || undefined, model: model || undefined });

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  return (
    <div className="flex-1 bg-navy-50/50 pb-24">
      <div className="ora-container pt-14">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-xl">
            <h1 className="ora-heading text-4xl">Advisory Services</h1>
            <p className="mt-3 text-base leading-relaxed text-steel-600">
              Commercial terms are scoped individually following an executive consultation.
            </p>
          </div>
          <ButtonLink to={user ? homePathFor(user) : "/sign-in"} variant="dark">
            {user ? "Open Your Portal" : "Client Sign In to Request"}
          </ButtonLink>
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-4 rounded-card border border-navy-100 bg-white p-4 shadow-sm">
          <label className="flex-1 min-w-56">
            <span className="sr-only">Filter by practice area</span>
            <select
              value={area}
              onChange={(event) => update("area", event.target.value)}
              className="ora-input mt-0"
            >
              <option value="">All Practice Areas</option>
              {areasQuery.data?.map((item) => (
                <option key={item.uuid} value={item.slug}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex-1 min-w-56">
            <span className="sr-only">Filter by engagement model</span>
            <select
              value={model}
              onChange={(event) => update("model", event.target.value)}
              className="ora-input mt-0"
            >
              <option value="">All Engagement Models</option>
              {ENGAGEMENT_MODELS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <p className="ml-auto text-sm text-steel-500" aria-live="polite">
            {servicesQuery.data
              ? `${servicesQuery.data.length} advisory offering${servicesQuery.data.length === 1 ? "" : "s"}`
              : "—"}
          </p>
        </div>

        <div className="mt-8">
          {servicesQuery.isPending && <LoadingPanel label="Loading advisory services…" />}
          {servicesQuery.isError && (
            <ErrorPanel
              message="We could not load the advisory services just now."
              onRetry={() => servicesQuery.refetch()}
            />
          )}
          {servicesQuery.data?.length === 0 && (
            <EmptyState
              title="No offerings match these filters"
              description="Clear a filter, or get in touch and we will scope an engagement to your requirement."
              action={<ButtonLink to="/contact">Talk to an Advisor</ButtonLink>}
            />
          )}
          {!!servicesQuery.data?.length && (
            <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
              {servicesQuery.data.map((service) => (
                <ServiceCard key={service.uuid} service={service} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ServiceCard({ service }: { service: Service }) {
  return (
    <article className="flex flex-col rounded-card border border-navy-100 bg-white p-6 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-action-500">
          {service.practice_area.name}
        </p>
        <Badge tone="neutral" className="shrink-0">
          {service.engagement_model_display}
        </Badge>
      </div>

      <h2 className="ora-heading mt-4 text-xl">{service.title}</h2>
      <p className="mt-3 text-sm leading-relaxed text-steel-600">{service.summary}</p>

      <div className="mt-6 rounded-lg border border-navy-100 bg-navy-50/60 p-4">
        {service.typical_timeline && (
          <div className="flex items-baseline justify-between gap-4 border-b border-navy-100 pb-3">
            <span className="text-sm text-steel-500">Typical Timeline</span>
            <span className="text-sm font-semibold text-navy-900">{service.typical_timeline}</span>
          </div>
        )}
        {service.milestones.length > 0 && (
          <div className="pt-3">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-navy-700">
              Key Milestones
            </p>
            <ul className="mt-2.5 space-y-1.5">
              {service.milestones.map((milestone) => (
                <li key={milestone.uuid} className="flex gap-2.5 text-sm text-steel-600">
                  <span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rounded-full bg-action-500" />
                  {milestone.name}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="mt-6 flex-1" />
      <ButtonLink to={`/contact?service=${service.slug}`} variant="secondary" className="mt-2 w-full">
        Request This Engagement
      </ButtonLink>
    </article>
  );
}
