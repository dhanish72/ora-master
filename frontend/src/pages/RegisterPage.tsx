import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/Button";
import { FormError } from "@/components/ui/Feedback";
import { homePathFor, useAuth } from "@/features/auth/AuthContext";
import { errorMessage } from "@/lib/api";
import { AuthShell } from "./SignInPage";

const ORGANISATION_TYPES = [
  { value: "corporate", label: "Corporate" },
  { value: "sme", label: "SME / MSME" },
  { value: "partnership", label: "Partnership Firm" },
  { value: "llp", label: "LLP" },
  { value: "association", label: "Association / Trust / NGO" },
  { value: "government", label: "Government / Semi-Government" },
  { value: "bank", label: "Cooperative / Private / Public-sector Bank" },
  { value: "other", label: "Other" },
];

export function RegisterPage() {
  const { register, login, user, isLoading } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (!isLoading && user) return <Navigate to={homePathFor(user)} replace />;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");

    if (password !== String(form.get("confirm_password") ?? "")) {
      setError("The two passwords do not match.");
      return;
    }

    setPending(true);
    try {
      await register({
        email,
        password,
        full_name: String(form.get("full_name") ?? ""),
        job_title: String(form.get("job_title") ?? ""),
        phone: String(form.get("phone") ?? ""),
        organisation_name: String(form.get("organisation_name") ?? ""),
        organisation_type: String(form.get("organisation_type") ?? "other"),
        industry: String(form.get("industry") ?? ""),
        city: String(form.get("city") ?? ""),
      });
      const { user: created } = await login(email, password);
      navigate(homePathFor(created), { replace: true });
    } catch (err) {
      setError(errorMessage(err, "We could not create your account."));
    } finally {
      setPending(false);
    }
  };

  return (
    <AuthShell
      wide
      title="Register Your Organisation"
      subtitle="Step 01 — requirement intake. Create the primary portal account for your organisation."
      footer={
        <>
          Already registered?{" "}
          <Link to="/sign-in" className="font-semibold text-action-500 hover:text-action-600">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        <FormError message={error} />

        <fieldset className="space-y-5">
          <legend className="text-xs font-semibold uppercase tracking-[0.14em] text-steel-500">
            Your organisation
          </legend>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="organisation_name" className="ora-label">
                Organisation name <span className="text-red-600">*</span>
              </label>
              <input
                id="organisation_name"
                name="organisation_name"
                required
                className="ora-input"
                autoComplete="organization"
              />
            </div>
            <div>
              <label htmlFor="organisation_type" className="ora-label">
                Type
              </label>
              <select id="organisation_type" name="organisation_type" className="ora-input" defaultValue="corporate">
                {ORGANISATION_TYPES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="industry" className="ora-label">
                Industry
              </label>
              <input id="industry" name="industry" className="ora-input" />
            </div>
            <div>
              <label htmlFor="city" className="ora-label">
                City
              </label>
              <input id="city" name="city" className="ora-input" autoComplete="address-level2" />
            </div>
          </div>
        </fieldset>

        <fieldset className="space-y-5 border-t border-navy-100 pt-6">
          <legend className="text-xs font-semibold uppercase tracking-[0.14em] text-steel-500">
            Primary contact
          </legend>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="full_name" className="ora-label">
                Full name <span className="text-red-600">*</span>
              </label>
              <input id="full_name" name="full_name" required className="ora-input" autoComplete="name" />
            </div>
            <div>
              <label htmlFor="job_title" className="ora-label">
                Job title
              </label>
              <input id="job_title" name="job_title" className="ora-input" autoComplete="organization-title" />
            </div>
            <div>
              <label htmlFor="email" className="ora-label">
                Work email <span className="text-red-600">*</span>
              </label>
              <input id="email" name="email" type="email" required className="ora-input" autoComplete="email" />
            </div>
            <div>
              <label htmlFor="phone" className="ora-label">
                Phone
              </label>
              <input id="phone" name="phone" type="tel" className="ora-input" autoComplete="tel" />
            </div>
            <div>
              <label htmlFor="password" className="ora-label">
                Password <span className="text-red-600">*</span>
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                minLength={10}
                className="ora-input"
                autoComplete="new-password"
                aria-describedby="password-help"
              />
              <p id="password-help" className="mt-1.5 text-xs text-steel-500">
                At least 10 characters, not entirely numeric.
              </p>
            </div>
            <div>
              <label htmlFor="confirm_password" className="ora-label">
                Confirm password <span className="text-red-600">*</span>
              </label>
              <input
                id="confirm_password"
                name="confirm_password"
                type="password"
                required
                className="ora-input"
                autoComplete="new-password"
              />
            </div>
          </div>
        </fieldset>

        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? "Creating account…" : "Create Portal Account"}
        </Button>
      </form>
    </AuthShell>
  );
}
