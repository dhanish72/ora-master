import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";

import { Button } from "@/components/ui/Button";
import { FormError } from "@/components/ui/Feedback";
import { usePracticeAreas } from "@/features/public/hooks";
import { api, errorMessage } from "@/lib/api";
import type { EnquiryPayload } from "@/types/api";

export function ContactPage() {
  const [params] = useSearchParams();
  const areasQuery = usePracticeAreas();
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: async (payload: EnquiryPayload) => {
      const { data } = await api.post<{ detail: string }>("/crm/enquiries/", payload);
      return data;
    },
    onError: (err) => setError(errorMessage(err, "We could not submit your enquiry.")),
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const form = new FormData(event.currentTarget);
    mutation.mutate({
      contact_name: String(form.get("contact_name") ?? ""),
      contact_email: String(form.get("contact_email") ?? ""),
      contact_phone: String(form.get("contact_phone") ?? ""),
      company_name: String(form.get("company_name") ?? ""),
      message: String(form.get("message") ?? ""),
      practice_area_slug: (form.get("practice_area_slug") as string) || null,
      service_slug: params.get("service"),
    });
  };

  return (
    <div className="flex-1 bg-navy-50/50 py-16">
      <div className="ora-container grid gap-12 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <h1 className="ora-heading text-4xl">Get in Touch</h1>
          <p className="mt-4 text-base leading-relaxed text-steel-600">
            Tell us what you need assessed. An ORA advisor will reply to arrange an executive
            consultation — commercial terms are scoped individually afterwards.
          </p>

          <dl className="mt-10 space-y-6">
            {[
              ["Email", "omniriskadvisory@gmail.com", "mailto:omniriskadvisory@gmail.com"],
              ["Phone", "+91 99677 16982", "tel:+919967716982"],
              ["Location", "India", null],
            ].map(([term, value, href]) => (
              <div key={term}>
                <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-steel-500">
                  {term}
                </dt>
                <dd className="mt-1 text-base font-medium text-navy-900">
                  {href ? (
                    <a href={href} className="hover:text-action-500">
                      {value}
                    </a>
                  ) : (
                    value
                  )}
                </dd>
              </div>
            ))}
          </dl>

          <p className="mt-10 border-l-4 border-gold-400 pl-5 text-sm leading-relaxed text-steel-600">
            Already a client? Sign in to the portal to raise a structured request against an
            existing engagement.
          </p>
        </div>

        <div className="rounded-card border border-navy-100 bg-white p-8 shadow-sm">
          {mutation.isSuccess ? (
            <div className="py-10 text-center">
              <div
                aria-hidden="true"
                className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"
              >
                <svg viewBox="0 0 20 20" className="size-6" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M5 10.5l3.5 3.5L15 7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <h2 className="ora-heading mt-5 text-xl">Enquiry received</h2>
              <p className="mt-2 text-sm text-steel-600">{mutation.data.detail}</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <FormError message={error} />

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact_name" className="ora-label">
                    Your name <span className="text-red-600">*</span>
                  </label>
                  <input id="contact_name" name="contact_name" required className="ora-input" autoComplete="name" />
                </div>
                <div>
                  <label htmlFor="company_name" className="ora-label">
                    Organisation
                  </label>
                  <input id="company_name" name="company_name" className="ora-input" autoComplete="organization" />
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact_email" className="ora-label">
                    Email <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="contact_email"
                    name="contact_email"
                    type="email"
                    required
                    className="ora-input"
                    autoComplete="email"
                  />
                </div>
                <div>
                  <label htmlFor="contact_phone" className="ora-label">
                    Phone
                  </label>
                  <input id="contact_phone" name="contact_phone" type="tel" className="ora-input" autoComplete="tel" />
                </div>
              </div>

              <div>
                <label htmlFor="practice_area_slug" className="ora-label">
                  Practice area of interest
                </label>
                <select
                  id="practice_area_slug"
                  name="practice_area_slug"
                  className="ora-input"
                  defaultValue={params.get("area") ?? ""}
                >
                  <option value="">Not sure yet</option>
                  {areasQuery.data?.map((area) => (
                    <option key={area.uuid} value={area.slug}>
                      {area.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="message" className="ora-label">
                  What would you like assessed? <span className="text-red-600">*</span>
                </label>
                <textarea id="message" name="message" rows={5} required className="ora-input resize-y" />
              </div>

              <Button type="submit" size="lg" className="w-full" disabled={mutation.isPending}>
                {mutation.isPending ? "Sending…" : "Submit Enquiry"}
              </Button>
              <p className="text-xs leading-relaxed text-steel-500">
                Your details are used only to respond to this enquiry.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
