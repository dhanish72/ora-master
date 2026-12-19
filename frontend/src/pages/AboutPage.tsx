import { OraLockup } from "@/components/ui/Brand";
import { ButtonLink } from "@/components/ui/Button";
import { PracticeAreaGrid, SectionHeading } from "@/features/public/sections";

const VALUES = [
  { name: "Independence", body: "Our counsel is objective and in the client's interest first." },
  { name: "Integrity", body: "Transparent advice, honest assessment, no conflicts hidden from view." },
  { name: "Customisation", body: "Solutions built for the client, not repackaged from a template." },
  { name: "Expertise", body: "Grounded in two decades of insurance and risk experience." },
  { name: "Partnership", body: "We work alongside clients for the long term, not transaction to transaction." },
];

const CLIENTS = [
  "Partnership Firms, LLPs, SMEs and MSMEs",
  "Corporate organisations and business platforms",
  "Associations, Trusts and Non-Governmental Organisations",
  "Semi-Government and Government institutions, and policymaking bodies",
  "Cooperative, private and public-sector banks",
  "Knowledge-sharing and professional platforms",
];

export function AboutPage() {
  return (
    <>
      <section className="border-b border-navy-100 bg-navy-50/50 py-16">
        <div className="ora-container grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:items-center">
          <div>
            <h1 className="ora-heading text-4xl">Who We Are</h1>
            <p className="mt-5 text-base leading-relaxed text-steel-600">
              Omni Risk Advisory (ORA) is a professional Risk Management, Consulting and Advisory
              firm providing customised solutions to businesses and institutions across industries.
              We help organisations identify, assess and mitigate the risks that stand between them
              and their objectives — through independent, unbiased advice they can act on with
              confidence.
            </p>
            <p className="mt-4 text-base leading-relaxed text-steel-600">
              ORA is an independent advisory practice, backed by two decades of hands-on experience
              in risk and insurance. Our only commitment is to the client's interest.
            </p>
          </div>
          <div className="flex justify-center lg:justify-end">
            <OraLockup className="w-64" />
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="ora-container grid gap-10 md:grid-cols-2">
          <div className="rounded-card border border-navy-100 bg-white p-8 shadow-sm">
            <p className="ora-eyebrow">Our Vision</p>
            <p className="mt-4 text-base leading-relaxed text-steel-600">
              To be a trusted, independent risk advisory partner that helps organisations across
              India make confident, well-informed decisions in the face of uncertainty.
            </p>
          </div>
          <div className="rounded-card border border-navy-100 bg-white p-8 shadow-sm">
            <p className="ora-eyebrow">Our Mission</p>
            <p className="mt-4 text-base leading-relaxed text-steel-600">
              To deliver clear, customised and unbiased risk solutions — combining rigorous
              analysis, practical advisory and strong domain expertise — that protect and create
              value for every client we serve.
            </p>
          </div>
        </div>
      </section>

      <section className="border-t border-navy-100 bg-navy-50/50 py-20">
        <div className="ora-container">
          <SectionHeading eyebrow="Our Values" title="What we hold to" />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {VALUES.map((value) => (
              <div key={value.name} className="ora-card">
                <h3 className="ora-heading text-lg">{value.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-steel-600">{value.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="ora-container">
          <SectionHeading eyebrow="Leadership" title="Founder & Leadership" />
          <div className="mt-10 grid gap-10 lg:grid-cols-[1.5fr_1fr]">
            <div>
              <h3 className="ora-heading text-2xl">Hemang Jangla — Founder</h3>
              <p className="mt-4 text-base leading-relaxed text-steel-600">
                Hemang Jangla is the Founder and guiding force behind Omni Risk Advisory. He brings
                two decades of hands-on experience in risk management, insurance and claims across
                corporate and retail segments — expertise that forms the backbone of ORA's advisory
                practice.
              </p>
              <p className="mt-4 text-base leading-relaxed text-steel-600">
                At ORA, Hemang sets the strategic direction, mentors the team and brings deep domain
                expertise to every engagement.
              </p>
              <figure className="mt-8 border-l-4 border-gold-400 pl-6">
                <blockquote className="text-lg font-medium leading-relaxed text-navy-800">
                  “Good risk advice is honest, independent and built around the client — that is the
                  standard ORA is founded on.”
                </blockquote>
                <figcaption className="mt-3 text-sm text-steel-500">
                  — Hemang Jangla, Founder
                </figcaption>
              </figure>
            </div>

            <dl className="divide-y divide-navy-100 rounded-card border border-navy-100 bg-white p-6 shadow-sm">
              {[
                ["Founder", "Hemang Jangla"],
                ["Managing Partner", "Amita Gauda — Management & Operations"],
                ["Structure", "Partnership Firm (planned LLP conversion)"],
                ["Discipline", "Risk Management · Consulting · Advisory"],
                ["Established", "2026 · India"],
              ].map(([term, value]) => (
                <div key={term} className="py-3.5 first:pt-0 last:pb-0">
                  <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-steel-500">
                    {term}
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-navy-900">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section className="border-t border-navy-100 bg-navy-50/50 py-20">
        <div className="ora-container">
          <SectionHeading eyebrow="Who We Serve" title="Organisations and institutions" />
          <ul className="mt-10 grid gap-3 sm:grid-cols-2">
            {CLIENTS.map((item) => (
              <li
                key={item}
                className="flex gap-3 rounded-lg border border-navy-100 bg-white px-4 py-3.5 text-sm text-steel-700"
              >
                <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-gold-400" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="py-20">
        <div className="ora-container">
          <SectionHeading eyebrow="Scope of Work" title="Six Advisory Practice Areas" />
          <PracticeAreaGrid />
          <div className="mt-12">
            <ButtonLink to="/services" size="lg">
              View Advisory Services
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
