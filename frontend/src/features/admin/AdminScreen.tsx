import { useMemo, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/Button";
import { DataTable, PageHeader, type Column } from "@/components/ui/DataTable";
import { EmptyState, ErrorPanel, LoadingPanel } from "@/components/ui/Feedback";
import { ConfirmDialog } from "@/components/ui/Modal";
import { useAuth } from "@/features/auth/AuthContext";
import { errorMessage } from "@/lib/api";

import { ResourceEditor } from "./ResourceEditor";
import { useAdminDelete, useAdminList, type Resource } from "./crud";
import type { FieldSpec } from "./schema";

export interface RowAction<T> {
  label: string;
  /** Hidden when this returns false, so an action never offers an illegal move. */
  when?: (row: T) => boolean;
  run: (row: T) => void;
  pending?: boolean;
  variant?: "secondary" | "primary" | "danger";
}

/**
 * One admin resource as a screen: search, create, edit, delete and whatever
 * resource-specific actions the caller passes in.
 *
 * Every screen in the console is this component with a different registry
 * entry, which is what keeps eleven CRUD surfaces consistent — and what makes
 * a fix to error handling or focus management land on all of them at once.
 */
export function AdminScreen<T extends { uuid: string }>({
  resource,
  fields,
  columns,
  title,
  description,
  singular,
  searchKeys,
  rowActions,
  deleteWarning,
  currentFileName,
  canWrite = true,
  readOnlyNote,
  extraHeaderActions,
}: {
  resource: Resource<T>;
  fields: FieldSpec[];
  columns: Array<Column<T>>;
  title: string;
  description: string;
  singular: string;
  /** Row properties the search box filters on. */
  searchKeys: Array<keyof T & string>;
  rowActions?: Array<RowAction<T>>;
  deleteWarning?: (row: T) => string;
  currentFileName?: (row: T) => string | null;
  canWrite?: boolean;
  readOnlyNote?: string;
  extraHeaderActions?: ReactNode;
}) {
  const { user } = useAuth();
  const { data, isPending, isError, error, refetch } = useAdminList(resource);
  const remove = useAdminDelete(resource);

  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<T | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<T | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const writable = canWrite && (user?.is_ora_staff ?? false);

  const rows = useMemo(() => {
    if (!data) return [];
    const needle = query.trim().toLowerCase();
    if (!needle) return data;
    return data.filter((row) =>
      searchKeys.some((key) => String(row[key] ?? "").toLowerCase().includes(needle)),
    );
  }, [data, query, searchKeys]);

  const allColumns: Array<Column<T>> = writable
    ? [
        ...columns,
        {
          key: "__actions",
          header: "Actions",
          align: "right",
          srOnlyHeader: true,
          cell: (row) => (
            <div className="flex flex-wrap items-center justify-end gap-2">
              {rowActions
                ?.filter((action) => !action.when || action.when(row))
                .map((action) => (
                  <Button
                    key={action.label}
                    size="sm"
                    variant={action.variant ?? "secondary"}
                    disabled={action.pending}
                    onClick={() => action.run(row)}
                  >
                    {action.label}
                  </Button>
                ))}
              <Button size="sm" variant="secondary" onClick={() => setEditing(row)}>
                Edit
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-red-600 hover:bg-red-50"
                onClick={() => setDeleting(row)}
              >
                Delete
              </Button>
            </div>
          ),
        },
      ]
    : columns;

  return (
    <>
      <PageHeader
        title={title}
        description={description}
        actions={
          <>
            {extraHeaderActions}
            {writable && <Button onClick={() => setCreating(true)}>New {singular}</Button>}
          </>
        }
      />

      {!writable && readOnlyNote && (
        <p className="mb-5 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {readOnlyNote}
        </p>
      )}

      {actionError && (
        <div className="mb-5">
          <ErrorPanel message={actionError} />
        </div>
      )}

      {!!data?.length && (
        <div className="mb-5 max-w-sm">
          <label htmlFor="admin-search" className="sr-only">
            Search {title}
          </label>
          <input
            id="admin-search"
            type="search"
            value={query}
            placeholder={`Search ${title.toLowerCase()}…`}
            onChange={(event) => setQuery(event.target.value)}
            className="ora-input mt-0"
          />
        </div>
      )}

      {isPending && <LoadingPanel label={`Loading ${title.toLowerCase()}…`} />}
      {isError && (
        <ErrorPanel message={errorMessage(error, `We could not load ${title.toLowerCase()}.`)} onRetry={refetch} />
      )}

      {data?.length === 0 && (
        <EmptyState
          title={`No ${title.toLowerCase()} yet`}
          description={`Create the first ${singular.toLowerCase()} to get started.`}
          action={writable && <Button onClick={() => setCreating(true)}>New {singular}</Button>}
        />
      )}

      {!!data?.length && rows.length === 0 && (
        <EmptyState title="Nothing matches that search" description="Try a shorter search term." />
      )}

      {rows.length > 0 && (
        <>
          <DataTable
            columns={allColumns}
            rows={rows}
            rowKey={(row) => row.uuid}
            caption={title}
          />
          <p className="mt-3 text-xs text-steel-500">
            {rows.length} of {data?.length} {title.toLowerCase()}
          </p>
        </>
      )}

      {(creating || editing) && (
        <ResourceEditor
          resource={resource}
          fields={fields}
          row={editing}
          open
          title={editing ? `Edit ${singular.toLowerCase()}` : `New ${singular.toLowerCase()}`}
          currentFileName={currentFileName}
          onClose={() => {
            setCreating(false);
            setEditing(null);
          }}
        />
      )}

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        pending={remove.isPending}
        destructive
        confirmLabel="Delete"
        title={`Delete this ${singular.toLowerCase()}?`}
        body={
          deleting && deleteWarning
            ? deleteWarning(deleting)
            : "This cannot be undone. Records that reference it may be removed with it."
        }
        onConfirm={() => {
          if (!deleting) return;
          setActionError(null);
          remove.mutate(resource.lookup(deleting), {
            onSuccess: () => setDeleting(null),
            onError: (err) => {
              setActionError(errorMessage(err, "That record could not be deleted."));
              setDeleting(null);
            },
          });
        }}
      />
    </>
  );
}
