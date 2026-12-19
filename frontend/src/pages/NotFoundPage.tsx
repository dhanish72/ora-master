import { ButtonLink } from "@/components/ui/Button";

export function NotFoundPage() {
  return (
    <div className="ora-container flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-action-500">404</p>
      <h1 className="ora-heading mt-4 text-3xl">This page could not be found</h1>
      <p className="mt-3 max-w-md text-base text-steel-600">
        The page you are looking for may have moved, or the link may be out of date.
      </p>
      <div className="mt-8 flex gap-3">
        <ButtonLink to="/">Back to Home</ButtonLink>
        <ButtonLink to="/contact" variant="secondary">
          Contact ORA
        </ButtonLink>
      </div>
    </div>
  );
}
