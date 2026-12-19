import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";

import { OraLockup } from "@/components/ui/Brand";
import { Button } from "@/components/ui/Button";
import { FormError } from "@/components/ui/Feedback";
import { homePathFor, useAuth } from "@/features/auth/AuthContext";
import { errorMessage } from "@/lib/api";

export function SignInPage() {
  const { login, user, isLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (!isLoading && user) return <Navigate to={homePathFor(user)} replace />;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setPending(true);
    const form = new FormData(event.currentTarget);
    try {
      const { user: signedIn } = await login(
        String(form.get("email") ?? ""),
        String(form.get("password") ?? ""),
      );
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from ?? homePathFor(signedIn), { replace: true });
    } catch (err) {
      setError(errorMessage(err, "Those credentials were not recognised."));
    } finally {
      setPending(false);
    }
  };

  return (
    <AuthShell
      title="Client Portal Sign In"
      subtitle="Access your engagements, proposals, contracts and reports."
      footer={
        <>
          No account yet?{" "}
          <Link to="/register" className="font-semibold text-action-500 hover:text-action-600">
            Register your organisation
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <FormError message={error} />
        <div>
          <label htmlFor="email" className="ora-label">
            Email
          </label>
          <input id="email" name="email" type="email" required autoComplete="email" className="ora-input" />
        </div>
        <div>
          <label htmlFor="password" className="ora-label">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
            className="ora-input"
          />
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? "Signing in…" : "Sign In"}
        </Button>
      </form>
    </AuthShell>
  );
}

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
  wide = false,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-navy-50/60">
      <div className="flex flex-1 items-center justify-center px-6 py-14">
        <div className={wide ? "w-full max-w-2xl" : "w-full max-w-md"}>
          <div className="text-center">
            <Link to="/" className="inline-block" aria-label="Omni Risk Advisory, home">
              <OraLockup className="mx-auto w-44" />
            </Link>
            <h1 className="ora-heading mt-8 text-2xl">{title}</h1>
            <p className="mt-2 text-sm text-steel-600">{subtitle}</p>
          </div>

          <div className="mt-8 rounded-card border border-navy-100 bg-white p-8 shadow-sm">
            {children}
          </div>

          <p className="mt-6 text-center text-sm text-steel-600">{footer}</p>
          <p className="mt-2 text-center text-sm">
            <Link to="/" className="text-steel-500 hover:text-navy-800">
              ← Back to the website
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
