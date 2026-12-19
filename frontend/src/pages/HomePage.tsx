import { ButtonLink } from "@/components/ui/Button";
import {
  EngagementApproach,
  PracticeAreaGrid,
  SectionHeading,
} from "@/features/public/sections";

const HERO_CARDS = [
  {
    index: "01",
    kicker: "Assessment & Advisory",
    title: "Enterprise Risk & Mitigation",
    body: "Comprehensive risk identification, control mapping, and strategic advisory.",
  },
  {
    index: "02",
    kicker: "Governance & SOPs",
    title: "Frameworks & Operating Procedures",
    body: "Tailored compliance playbooks and operational governance models.",
  },
  {
    index: "03",
    kicker: "Digital Delivery",
    title: "Live Milestones & Executive Reports",
    body: "End-to-end tracking from consultation and contracts to final report delivery.",
  },
];

const DIFFERENTIATORS = [
  {
    title: "Independent & Unbiased",
    body: "Advice driven by your interest, not by any single product or provider.",
  },
  {
    title: "Customised Solutions",
    body: "Risk frameworks and reports designed around your industry and operations.",
  },
  {
    title: "End-to-End Advisory",
    body: "From risk identification through mitigation strategy and ongoing support.",
  },
  {
    title: "Two Decades of Experience",
    body: "Grounded in twenty years of hands-on risk, insurance and claims practice.",
  },
];

export function HomePage() {
  return (
    <>
      <Hero />

      <section id="practice-areas" className="scroll-mt-20 bg-navy-50/60 py-20 sm:py-24">
        <div className="ora-container">
          <SectionHeading
            eyebrow="Core Capabilities"
            title="Six Advisory Practice Areas"
            description="Select a practice area to see the advisory offerings within it."
          />
          <PracticeAreaGrid />
        </div>
      </section>

      <section className="py-20 sm:py-24">
        <div className="ora-container">
          <SectionHeading
            eyebrow="Why ORA"
            title="Independent by design"
            description="Our only commitment is to the client's interest — the advice we give is objective, practical and tailored, never tied to any single product or provider."
          />
          <div className="mt-12 grid gap-5 sm:grid-cols-2">
            {DIFFERENTIATORS.map((item) => (
              <div key={item.title} className="ora-card">
                <h3 className="ora-heading text-lg">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-steel-600">{item.body}</p>
              </div>
            ))}
          </div>

          <figure className="mt-14 border-l-4 border-gold-400 pl-6">
            <blockquote className="text-xl font-medium leading-relaxed text-navy-800 sm:text-2xl">
              “We exist to give organisations clarity on the risks they carry — and a clear,
              unbiased path to managing them.”
            </blockquote>
          </figure>
        </div>
      </section>

      <section className="border-t border-navy-100 py-20 sm:py-24">
        <div className="ora-container">
          <SectionHeading eyebrow="Engagement Approach" title="From Inquiry to Executive Report" />
          <EngagementApproach />
        </div>
      </section>

      <section className="bg-navy-900 py-20 text-white sm:py-24">
        <div className="ora-container flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Ready to map the risks you carry?
            </h2>
            <p className="mt-4 text-base leading-relaxed text-navy-200">
              Commercial terms are scoped individually following an executive consultation.
              Register your organisation to submit a structured requirement.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <ButtonLink to="/register" size="lg">
              Register Your Organisation
            </ButtonLink>
            <ButtonLink
              to="/contact"
              size="lg"
              variant="secondary"
              className="border-white/25 bg-white/5 text-white hover:bg-white/10"
            >
              Talk to an Advisor
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}

function Hero() {
  return (
    <section className="relative isolate overflow-hidden bg-navy-900">
      <div aria-hidden="true" className="absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(90%_70%_at_75%_15%,theme(colors.steel.600)_0%,transparent_60%)] opacity-50" />
        <div className="absolute inset-0 bg-[linear-gradient(115deg,theme(colors.navy.950)_25%,theme(colors.navy.800)_70%,theme(colors.steel.800)_100%)]" />
        <div className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(theme(colors.white)_1px,transparent_1px),linear-gradient(90deg,theme(colors.white)_1px,transparent_1px)] [background-size:64px_64px]" />
      </div>

      <div className="ora-container relative grid gap-14 py-24 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:py-32">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-steel-300">
            Omni Risk Advisory
          </p>
          <h1 className="mt-5 text-4xl font-semibold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
            Strategic Risk Management &amp; Institutional Resilience.
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-navy-200 sm:text-lg">
            We partner with boards and leadership teams to identify operational risks,
            design resilient governance frameworks, and deliver structured consulting
            engagements through a confidential digital portal.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <ButtonLink to="/services" size="lg">
              Explore Advisory Services
            </ButtonLink>
            <ButtonLink
              to="#practice-areas"
              size="lg"
              variant="secondary"
              className="border-white/20 bg-white/5 text-white hover:bg-white/10"
            >
              Practice Areas
            </ButtonLink>
          </div>
          <p className="mt-8 text-sm text-steel-300">
            Data, Insights, Wisdom, Protection.
          </p>
        </div>

        <div className="flex flex-col gap-4">
          {HERO_CARDS.map((card) => (
            <article
              key={card.index}
              className="rounded-card border border-white/12 bg-white/[0.07] p-6 backdrop-blur-sm
                         transition-colors duration-200 hover:bg-white/[0.11]"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-steel-300">
                {card.index} · {card.kicker}
              </p>
              <h2 className="mt-3 text-lg font-semibold text-white">{card.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-navy-200">{card.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
