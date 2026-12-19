import { useCallback, useEffect, useState } from "react";

import { fieldErrors } from "@/lib/api";

/**
 * Local state for one admin form, reset whenever the row being edited changes.
 *
 * Server validation is the only validation that counts here: the backend
 * serializers already enforce the real rules (unique email, client needs an
 * organisation, milestone weights), so the form shows what DRF sends back
 * instead of keeping a second, drifting copy of those rules.
 */
export function useAdminForm<V extends Record<string, unknown>>(initial: V, resetKey?: string) {
  const [values, setValues] = useState<V>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setValues(initial);
    setErrors({});
    setFormError(null);
    // `initial` is rebuilt on every render, so the row identity is the signal
    // this effect watches; depending on `initial` would reset on every keystroke.
  }, [resetKey]);

  const setValue = useCallback(<K extends keyof V>(field: K, value: V[K]) => {
    setValues((previous) => ({ ...previous, [field]: value }));
    // Clearing the field's error on edit stops a stale message contradicting
    // what the user is now typing.
    setErrors((previous) => {
      if (!(field in previous)) return previous;
      const next = { ...previous };
      delete next[field as string];
      return next;
    });
  }, []);

  const applyServerError = useCallback((error: unknown) => {
    const { fields, formError: message } = fieldErrors(error);
    setErrors(fields);
    setFormError(message);
  }, []);

  const clearErrors = useCallback(() => {
    setErrors({});
    setFormError(null);
  }, []);

  return { values, setValues, setValue, errors, formError, applyServerError, clearErrors };
}
