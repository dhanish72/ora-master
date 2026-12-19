import type { Choice } from "@/components/ui/Form";
import type { RefSource } from "./options";

export type FieldKind =
  | "text"
  | "email"
  | "tel"
  | "url"
  | "number"
  | "decimal"
  | "date"
  | "datetime"
  | "password"
  | "textarea"
  | "select"
  | "checkbox"
  | "list"
  | "file"
  | "ref"
  | "refs";

export interface FieldSpec {
  name: string;
  label: string;
  kind: FieldKind;
  required?: boolean;
  hint?: string;
  placeholder?: string;
  /** For `select`. */
  choices?: Choice[];
  /** For `ref` and `refs`. */
  ref?: RefSource;
  /** Span both columns of the form grid. */
  wide?: boolean;
  /**
   * Required when creating, optional when editing, and omitted from the
   * payload if left blank. The password field: a new account needs one, an
   * edit only sends one when the manager is deliberately resetting it.
   */
  requiredOnCreate?: boolean;
  /** Shown when editing but not when creating, e.g. a status the server sets. */
  editOnly?: boolean;
  /** For `file`: accepted types, and the row property naming the current file. */
  accept?: string;
  rows?: number;
}

/** The empty value a kind starts from, so a form is never uncontrolled. */
export function blankValue(field: FieldSpec): unknown {
  switch (field.kind) {
    case "checkbox":
      return false;
    case "list":
    case "refs":
      return [];
    case "file":
      return null;
    default:
      return "";
  }
}

/** Pull a field's current value off an existing row for the edit form. */
export function valueFromRow(field: FieldSpec, row: Record<string, unknown>): unknown {
  const raw = row[field.name];
  if (raw === undefined) return blankValue(field);

  switch (field.kind) {
    case "checkbox":
      return Boolean(raw);
    case "list":
    case "refs":
      return Array.isArray(raw) ? raw.map(String) : [];
    case "file":
      // A file input cannot be pre-filled; the existing upload is shown as text.
      return null;
    case "datetime":
      // DRF sends ISO-8601 with a zone; <input type="datetime-local"> wants
      // exactly "YYYY-MM-DDTHH:mm" in local time.
      return raw ? toLocalDateTimeInput(String(raw)) : "";
    default:
      return raw === null ? "" : String(raw);
  }
}

function toLocalDateTimeInput(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}

/**
 * Turn form state into a request body.
 *
 * Empty strings become null for the optional relations and dates, because DRF
 * rejects "" where it expects a uuid or a date; required text fields keep the
 * empty string so the server reports the omission against the right field.
 * An untouched file input is dropped so a PATCH does not clear the upload.
 */
export function buildPayload(
  fields: FieldSpec[],
  values: Record<string, unknown>,
  mode: "create" | "edit",
): Record<string, unknown> {
  const payload: Record<string, unknown> = {};

  for (const field of fields) {
    if (mode === "create" && field.editOnly) continue;
    // A blank requiredOnCreate field on edit means "leave it as it is".
    if (mode === "edit" && field.requiredOnCreate && !values[field.name]) continue;

    const value = values[field.name];

    if (field.kind === "file") {
      if (value instanceof File) payload[field.name] = value;
      continue;
    }

    if (field.kind === "list") {
      const items = (Array.isArray(value) ? value : [])
        .map((item) => String(item).trim())
        .filter(Boolean);
      payload[field.name] = items;
      continue;
    }

    if (field.kind === "refs") {
      payload[field.name] = Array.isArray(value) ? value : [];
      continue;
    }

    if (field.kind === "checkbox") {
      payload[field.name] = Boolean(value);
      continue;
    }

    const text = value == null ? "" : String(value);
    const nullable =
      !field.required &&
      ["ref", "date", "datetime", "number", "decimal", "select"].includes(field.kind);

    if (text === "" && nullable) {
      payload[field.name] = null;
      continue;
    }
    if (text === "" && field.requiredOnCreate) continue;

    payload[field.name] =
      field.kind === "datetime" && text ? new Date(text).toISOString() : text;
  }

  return payload;
}
