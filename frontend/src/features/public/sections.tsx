import { Link } from "react-router-dom";

import { LoadingPanel } from "@/components/ui/Feedback";
import { usePracticeAreas } from "./hooks";

export const ENGAGEMENT_STEPS = [
  {
    step: "01",
    title: "Requirement Intake",
    body: "Register your organisation and submit structured scope parameters.",
  },
  {
    step: "02",
    title: "Executive Consultation",
    body: "Align with ORA specialists on operational risks and priorities.",
  },
  {
    step: "03",
    title: "Proposal & Agreement",
    body: "Review scoped deliverables and execute contracts digitally.",
  },
  {
    step: "04",
    title: "Tracked Execution",
    body: "Monitor consulting milestones in real time via the Client Portal.",
  },
  {
    step: "05",
    title: "Report Delivery",
    body: "Access customised advisory reports and share verified PDFs.",
  },
];

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
}: {
  eyebrow: string;
  title: string;
  description?: string;
  align?: "left" | "center";
}) {
  return (
    <div className={align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <p className="ora-eyebrow">{eyebrow}</p>
      <h2 className="ora-heading mt-3 text-3xl sm:text-4xl">{title}</h2>
      {description && <p className="mt-4 text-base leading-relaxed text-steel-600">{description}</p>}
    </div>
  );
}

export function PracticeAreaGrid({ linkToServices = true }: { linkToServices?: boolean }) {
  const { data, isPending, isError } = usePracticeAreas();

  if (isPending) return <LoadingPanel label="Loading practice areas…" />;
  if (isError || !data?.length) return null;

  return (
    <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {data.map((area) => {
        const card = (
          <>
            <p className="text-sm font-semibold text-action-500">{area.code}</p>
            <h3 className="ora-heading mt-3 text-lg">{area.name}</h3>
            <p className="mt-2 text-sm leading-relaxed text-steel-600">{area.summary}</p>
            {area.service_count > 0 && (
              <p className="mt-4 text-xs font-medium text-steel-500">
                {area.service_count} advisory offering{area.service_count === 1 ? "" : "s"}
              </p>
            )}
          </>
        );

        return linkToServices ? (
          <Link
            key={area.uuid}
            to={`/services?area=${area.slug}`}
            className="ora-card block focus-visible:ring-2 focus-visible:ring-action-500"
          >
            {card}
          </Link>
        ) : (
          <div key={area.uuid} className="ora-card">
            {card}
          </div>
        );
      })}
    </div>
  );
}

export function EngagementApproach() {
  return (
    <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
      {ENGAGEMENT_STEPS.map((item) => (
        <div
          key={item.step}
          className="rounded-card border border-navy-100 bg-navy-50/50 p-5"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-action-500">
            Step {item.step}
          </p>
          <h3 className="ora-heading mt-3 text-base">{item.title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-steel-600">{item.body}</p>
        </div>
      ))}
    </div>
  );
}
