import { ButtonLink } from "@/components/ui/Button";
import { EngagementApproach, SectionHeading } from "@/features/public/sections";

const CYCLE = [
  { name: "Analyse", body: "Understand the organisation, its operations, environment and objectives." },
  { name: "Advise", body: "Map the risks that matter and assess their likelihood and impact." },
  { name: "Mitigate", body: "Design practical measures the client can actually implement." },
  { name: "Protect", body: "Document findings in clear, usable reports and support execution." },
];

const ENGAGEMENT_MODELS = [
  {
    name: "Retainer",
    body: "Ongoing advisory partnership with continuous risk support, quarterly control reviews and an annual board summary.",
  },
  {
    name: "Project",
    body: "One-time assignments scoped to a specific risk or decision, delivered against a fixed milestone plan.",
  },
];

export function ApproachPage() {
  return (
    <>
      <section className="border-b border-navy-100 bg-navy-50/50 py-16">
        <div className="ora-container">
          <h1 className="ora-heading text-4xl">Engagement Approach</h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-steel-600">
            Every engagement is scoped to the client's requirement, with commercial terms agreed
            mutually and reviewed as needs evolve.
          </p>
        </div>
      </section>

      <section className="py-20">
        <div className="ora-container">
          <SectionHeading eyebrow="Digital Delivery" title="From Inquiry to Executive Report" />
          <EngagementApproach />
        </div>
      </section>

      <section className="border-t border-navy-100 bg-navy-50/50 py-20">
        <div className="ora-container">
          <SectionHeading
            eyebrow="Our Method"
            title="Analyse → Advise → Mitigate → Protect"
            description="A simple, repeatable cycle that keeps engagements focused on outcomes — and scales from a single assignment to a long-term advisory relationship."
          />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {CYCLE.map((item, index) => (
              <div key={item.name} className="ora-card">
                <span className="text-sm font-semibold text-gold-500">0{index + 1}</span>
                <h3 className="ora-heading mt-3 text-lg">{item.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-steel-600">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="ora-container">
          <SectionHeading eyebrow="How We Engage" title="Two commercial models" />
          <div className="mt-12 grid gap-6 md:grid-cols-2">
            {ENGAGEMENT_MODELS.map((item) => (
              <div key={item.name} className="rounded-card border border-navy-100 bg-white p-8 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-action-500">
                  {item.name}
                </p>
                <p className="mt-4 text-base leading-relaxed text-steel-600">{item.body}</p>
              </div>
            ))}
          </div>
          <div className="mt-12">
            <ButtonLink to="/contact" size="lg">
              Request an Executive Consultation
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
