import { useMemo, type FormEvent } from "react";

import {
  CheckboxField,
  FileField,
  FormGrid,
  ListField,
  SelectField,
  TextAreaField,
  TextField,
  type Choice,
} from "@/components/ui/Form";
import { Spinner } from "@/components/ui/Feedback";
import { cn } from "@/lib/cn";

import { FormModal } from "./FormModal";
import type { Resource } from "./crud";
import { useAdminCreate, useAdminUpdate } from "./crud";
import { useRefOptions, type RefSource } from "./options";
import { blankValue, buildPayload, valueFromRow, type FieldSpec } from "./schema";
import { useAdminForm } from "./useAdminForm";

type Row = Record<string, unknown>;

/** Interfaces have no implicit index signature, so read fields through this. */
const asRow = (value: object): Row => value as unknown as Row;

/** One reference field's options, loaded only while the editor is open. */
function RefSelect({
  field,
  value,
  error,
  open,
  onChange,
}: {
  field: FieldSpec;
  value: string;
  error?: string;
  open: boolean;
  onChange: (next: string) => void;
}) {
  const { data, isPending } = useRefOptions(field.ref as RefSource, open);
  return (
    <SelectField
      label={field.label}
      hint={isPending ? "Loading options…" : field.hint}
      error={error}
      required={field.required}
      wrapClassName={field.wide ? "sm:col-span-2" : undefined}
      value={value}
      choices={data ?? []}
      placeholder={field.required ? "Select…" : "— none —"}
      disabled={isPending}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

function RefCheckboxes({
  field,
  value,
  open,
  onChange,
}: {
  field: FieldSpec;
  value: string[];
  open: boolean;
  onChange: (next: string[]) => void;
}) {
  const { data, isPending } = useRefOptions(field.ref as RefSource, open);
  const toggle = (option: string) =>
    onChange(value.includes(option) ? value.filter((v) => v !== option) : [...value, option]);

  return (
    <div className={field.wide ? "sm:col-span-2" : undefined}>
      <p className="ora-label">{field.label}</p>
      {field.hint && <p className="text-xs text-steel-500">{field.hint}</p>}
      <div className="mt-2 space-y-2 rounded-lg border border-navy-200 p-3">
        {isPending && <Spinner className="size-4" />}
        {data?.length === 0 && <p className="text-sm text-steel-500">No options available.</p>}
        {data?.map((option) => (
          <CheckboxField
            key={option.value}
            label={option.label}
            checked={value.includes(option.value)}
            onChange={() => toggle(option.value)}
          />
        ))}
      </div>
    </div>
  );
}

const INPUT_TYPES: Partial<Record<FieldSpec["kind"], string>> = {
  text: "text",
  email: "email",
  tel: "tel",
  url: "url",
  number: "number",
  decimal: "number",
  date: "date",
  datetime: "datetime-local",
  password: "password",
};

/**
 * Create or edit one record of a resource from its field schema.
 *
 * `row` decides the mode: absent means create. Its uuid is also the reset key,
 * so switching straight from one row's editor to another's clears the previous
 * values and errors instead of carrying them over.
 */
export function ResourceEditor<T extends { uuid: string }>({
  resource,
  fields,
  row,
  open,
  onClose,
  title,
  currentFileName,
}: {
  resource: Resource<T>;
  fields: FieldSpec[];
  row?: T | null;
  open: boolean;
  onClose: () => void;
  title: string;
  /** Names the upload already attached to `row`, for the file field's caption. */
  currentFileName?: (row: T) => string | null;
}) {
  const mode: "create" | "edit" = row ? "edit" : "create";
  // editOnly fields describe state the server owns on creation (a status it
  // assigns, a timestamp it stamps), so they only appear once the row exists.
  const visible = useMemo(
    () => (mode === "create" ? fields.filter((f) => !f.editOnly) : fields),
    [fields, mode],
  );

  const initial = useMemo(() => {
    const state: Row = {};
    for (const field of visible) {
      state[field.name] = row ? valueFromRow(field, asRow(row)) : blankValue(field);
    }
    return state;
  }, [visible, row]);

  const form = useAdminForm(initial, row ? String(row.uuid) : "new");
  const create = useAdminCreate(resource);
  const update = useAdminUpdate(resource);
  const pending = create.isPending || update.isPending;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    form.clearErrors();
    const payload = buildPayload(visible, form.values, mode);

    const onError = (error: unknown) => form.applyServerError(error);
    if (row) {
      update.mutate(
        { id: resource.lookup(row), payload },
        { onSuccess: onClose, onError },
      );
    } else {
      create.mutate(payload, { onSuccess: onClose, onError });
    }
  };

  return (
    <FormModal
      open={open}
      onClose={onClose}
      title={title}
      submitLabel={mode === "create" ? "Create" : "Save changes"}
      pending={pending}
      formError={form.formError}
      onSubmit={submit}
      size="xl"
    >
      <FormGrid>
        {visible.map((field) => {
          const error = form.errors[field.name];
          const wrap = field.wide ? "sm:col-span-2" : undefined;

          if (field.kind === "ref") {
            return (
              <RefSelect
                key={field.name}
                field={field}
                open={open}
                value={String(form.values[field.name] ?? "")}
                error={error}
                onChange={(next) => form.setValue(field.name, next)}
              />
            );
          }

          if (field.kind === "refs") {
            return (
              <RefCheckboxes
                key={field.name}
                field={field}
                open={open}
                value={(form.values[field.name] as string[]) ?? []}
                onChange={(next) => form.setValue(field.name, next)}
              />
            );
          }

          if (field.kind === "select") {
            return (
              <SelectField
                key={field.name}
                label={field.label}
                hint={field.hint}
                error={error}
                required={field.required}
                wrapClassName={wrap}
                value={String(form.values[field.name] ?? "")}
                choices={(field.choices ?? []) as Choice[]}
                placeholder={field.required ? "Select…" : "— none —"}
                onChange={(event) => form.setValue(field.name, event.target.value)}
              />
            );
          }

          if (field.kind === "checkbox") {
            return (
              <CheckboxField
                key={field.name}
                label={field.label}
                hint={field.hint}
                wrapClassName={cn("sm:col-span-2", wrap)}
                checked={Boolean(form.values[field.name])}
                onChange={(event) => form.setValue(field.name, event.target.checked)}
              />
            );
          }

          if (field.kind === "textarea") {
            return (
              <TextAreaField
                key={field.name}
                label={field.label}
                hint={field.hint}
                error={error}
                required={field.required}
                rows={field.rows}
                placeholder={field.placeholder}
                wrapClassName={cn("sm:col-span-2", wrap)}
                value={String(form.values[field.name] ?? "")}
                onChange={(event) => form.setValue(field.name, event.target.value)}
              />
            );
          }

          if (field.kind === "list") {
            return (
              <ListField
                key={field.name}
                label={field.label}
                hint={field.hint}
                error={error}
                wrapClassName={cn("sm:col-span-2", wrap)}
                value={(form.values[field.name] as string[]) ?? []}
                onChange={(next) => form.setValue(field.name, next)}
              />
            );
          }

          if (field.kind === "file") {
            return (
              <FileField
                key={field.name}
                label={field.label}
                hint={field.hint}
                error={error}
                accept={field.accept}
                wrapClassName={cn("sm:col-span-2", wrap)}
                currentName={row && currentFileName ? currentFileName(row) : null}
                onFile={(file) => form.setValue(field.name, file)}
              />
            );
          }

          return (
            <TextField
              key={field.name}
              label={field.label}
              hint={
                field.requiredOnCreate && mode === "edit"
                  ? "Leave blank to keep the current password"
                  : field.hint
              }
              error={error}
              required={field.required || (field.requiredOnCreate === true && mode === "create")}
              type={INPUT_TYPES[field.kind] ?? "text"}
              step={field.kind === "decimal" ? "0.01" : undefined}
              placeholder={field.placeholder}
              autoComplete={field.kind === "password" ? "new-password" : undefined}
              wrapClassName={wrap}
              value={String(form.values[field.name] ?? "")}
              onChange={(event) => form.setValue(field.name, event.target.value)}
            />
          );
        })}
      </FormGrid>
    </FormModal>
  );
}
