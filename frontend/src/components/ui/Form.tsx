import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { useId } from "react";

import { cn } from "@/lib/cn";

/** Label + control + hint + error, so every admin field is laid out alike. */
function Field({
  label,
  hint,
  error,
  required,
  htmlFor,
  children,
  className,
}: {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  htmlFor: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="ora-label">
        {label}
        {required && <span className="ml-0.5 text-red-600">*</span>}
      </label>
      {children}
      {error ? (
        <p className="mt-1 text-xs font-medium text-red-600">{error}</p>
      ) : (
        hint && <p className="mt-1 text-xs text-steel-500">{hint}</p>
      )}
    </div>
  );
}

type FieldShell = { label: string; hint?: string; error?: string; wrapClassName?: string };

export function TextField({
  label,
  hint,
  error,
  wrapClassName,
  className,
  ...rest
}: FieldShell & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      required={rest.required}
      htmlFor={id}
      className={wrapClassName}
    >
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        className={cn("ora-input", error && "border-red-400", className)}
        {...rest}
      />
    </Field>
  );
}

export function TextAreaField({
  label,
  hint,
  error,
  wrapClassName,
  className,
  rows = 4,
  ...rest
}: FieldShell & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      required={rest.required}
      htmlFor={id}
      className={wrapClassName}
    >
      <textarea
        id={id}
        rows={rows}
        aria-invalid={error ? true : undefined}
        className={cn("ora-input resize-y", error && "border-red-400", className)}
        {...rest}
      />
    </Field>
  );
}

export interface Choice {
  value: string;
  label: string;
}

export function SelectField({
  label,
  hint,
  error,
  wrapClassName,
  className,
  choices,
  placeholder,
  ...rest
}: FieldShell &
  SelectHTMLAttributes<HTMLSelectElement> & { choices: Choice[]; placeholder?: string }) {
  const id = useId();
  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      required={rest.required}
      htmlFor={id}
      className={wrapClassName}
    >
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        className={cn("ora-input", error && "border-red-400", className)}
        {...rest}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {choices.map((choice) => (
          <option key={choice.value} value={choice.value}>
            {choice.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function CheckboxField({
  label,
  hint,
  wrapClassName,
  ...rest
}: Omit<FieldShell, "error"> & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div className={cn("flex items-start gap-3", wrapClassName)}>
      <input
        id={id}
        type="checkbox"
        className="mt-0.5 size-4 rounded border-navy-300 text-action-500 focus:ring-action-500/30"
        {...rest}
      />
      <div>
        <label htmlFor={id} className="text-sm font-medium text-navy-800">
          {label}
        </label>
        {hint && <p className="text-xs text-steel-500">{hint}</p>}
      </div>
    </div>
  );
}

/** File picker that names the current upload so an edit does not look empty. */
export function FileField({
  label,
  hint,
  error,
  wrapClassName,
  currentName,
  onFile,
  accept,
  required,
}: FieldShell & {
  currentName?: string | null;
  onFile: (file: File | null) => void;
  accept?: string;
  required?: boolean;
}) {
  const id = useId();
  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      required={required}
      htmlFor={id}
      className={wrapClassName}
    >
      <input
        id={id}
        type="file"
        accept={accept}
        required={required}
        onChange={(event) => onFile(event.target.files?.[0] ?? null)}
        className={cn(
          "mt-1.5 block w-full rounded-lg border border-navy-200 bg-white text-sm text-navy-800",
          "file:mr-3 file:rounded-l-lg file:border-0 file:bg-navy-50 file:px-4 file:py-2.5",
          "file:text-sm file:font-semibold file:text-navy-800 hover:file:bg-navy-100",
          error && "border-red-400",
        )}
      />
      {currentName && (
        <p className="mt-1 truncate text-xs text-steel-500">
          Currently attached: <span className="font-medium text-navy-700">{currentName}</span>
        </p>
      )}
    </Field>
  );
}

/** Editable list of short strings, for JSON array columns such as deliverables. */
export function ListField({
  label,
  hint,
  error,
  wrapClassName,
  value,
  onChange,
  placeholder = "Add an item",
  addLabel = "Add item",
}: FieldShell & {
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  addLabel?: string;
}) {
  const id = useId();
  const rows = value.length > 0 ? value : [""];

  const update = (index: number, text: string) => {
    const next = [...rows];
    next[index] = text;
    onChange(next);
  };

  return (
    <Field label={label} hint={hint} error={error} htmlFor={`${id}-0`} className={wrapClassName}>
      <div className="mt-1.5 space-y-2">
        {rows.map((row, index) => (
          <div key={index} className="flex gap-2">
            <input
              id={`${id}-${index}`}
              value={row}
              placeholder={placeholder}
              onChange={(event) => update(index, event.target.value)}
              className="ora-input mt-0"
            />
            <button
              type="button"
              aria-label={`Remove item ${index + 1}`}
              onClick={() => onChange(rows.filter((_, i) => i !== index))}
              className="shrink-0 rounded-lg border border-navy-200 px-3 text-steel-500 hover:bg-red-50 hover:text-red-600"
            >
              <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.75">
                <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => onChange([...rows, ""])}
          className="text-sm font-semibold text-action-500 hover:text-action-600"
        >
          + {addLabel}
        </button>
      </div>
    </Field>
  );
}

/** Two-column grid for form fields; children opt out with wrapClassName="sm:col-span-2". */
export function FormGrid({ children }: { children: ReactNode }) {
  return <div className="grid gap-5 sm:grid-cols-2">{children}</div>;
}
