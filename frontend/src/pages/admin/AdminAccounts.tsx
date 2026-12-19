import { Badge } from "@/components/ui/Badge";
import type { Column } from "@/components/ui/DataTable";
import { AdminScreen } from "@/features/admin/AdminScreen";
import {
  organisationFields,
  organisationResource,
  userFields,
  userResource,
} from "@/features/admin/registry";
import { formatDate } from "@/lib/format";
import type { AdminUser, Organisation } from "@/types/api";

export function AdminOrganisations() {
  const columns: Array<Column<Organisation>> = [
    {
      key: "name",
      header: "Organisation",
      cell: (row) => (
        <>
          <p className="font-medium text-navy-900">{row.name}</p>
          {row.legal_name && row.legal_name !== row.name && (
            <p className="mt-0.5 text-xs text-steel-500">{row.legal_name}</p>
          )}
        </>
      ),
    },
    { key: "type", header: "Type", cell: (row) => <Badge tone="neutral">{row.organisation_type_display}</Badge> },
    { key: "industry", header: "Industry", cell: (row) => <span className="text-sm text-steel-700">{row.industry || "—"}</span> },
    {
      key: "where",
      header: "Location",
      cell: (row) => (
        <span className="text-sm text-steel-600">
          {[row.city, row.state].filter(Boolean).join(", ") || "—"}
        </span>
      ),
    },
    { key: "gstin", header: "GSTIN", cell: (row) => <code className="text-xs text-steel-600">{row.gstin || "—"}</code> },
    {
      key: "created",
      header: "Added",
      align: "right",
      cell: (row) => <span className="text-sm text-steel-600">{formatDate(row.created_at)}</span>,
    },
  ];

  return (
    <AdminScreen
      resource={organisationResource}
      fields={organisationFields}
      columns={columns}
      title="Organisations"
      singular="Organisation"
      description="Every client company. All portal records are scoped to one of these."
      searchKeys={["name", "legal_name", "industry", "city", "gstin"]}
      readOnlyNote="Only ORA managers can add or edit client organisations."
      deleteWarning={(row) =>
        `While "${row.name}" still has user accounts the delete will be refused. With none left, deleting it also removes its proposals, contracts, engagements, invoices, consultations and reports — so deactivate the users and leave the organisation in place unless you are certain.`
      }
    />
  );
}

export function AdminUsers() {
  const columns: Array<Column<AdminUser>> = [
    {
      key: "name",
      header: "User",
      cell: (row) => (
        <>
          <p className="font-medium text-navy-900">{row.full_name}</p>
          <p className="mt-0.5 text-xs text-steel-500">{row.email}</p>
        </>
      ),
    },
    {
      key: "role",
      header: "Role",
      cell: (row) => (
        <Badge tone={row.is_ora_staff ? "info" : "neutral"}>{row.role_display}</Badge>
      ),
    },
    {
      key: "org",
      header: "Organisation",
      cell: (row) => (
        <span className="text-sm text-steel-700">
          {typeof row.organisation === "object" && row.organisation !== null
            ? row.organisation.name
            : (row.organisation_name ?? "")}
        </span>
      ),
    },
    { key: "title", header: "Job title", cell: (row) => <span className="text-sm text-steel-600">{row.job_title || "—"}</span> },
    {
      key: "flags",
      header: "Status",
      align: "right",
      cell: (row) => {
        const active = row.is_active !== false;
        return (
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            {row.is_primary_contact && <Badge tone="gold">Primary</Badge>}
            {!row.is_email_verified && <Badge tone="warning">Unverified</Badge>}
            <Badge tone={active ? "success" : "danger"}>{active ? "Active" : "Deactivated"}</Badge>
          </div>
        );
      },
    },
  ];

  return (
    <AdminScreen
      resource={userResource}
      fields={userFields}
      columns={columns}
      title="Users"
      singular="User"
      description="ORA staff and client contacts. A client account must name an organisation; an ORA account must not."
      searchKeys={["full_name", "email", "job_title"]}
      readOnlyNote="Only ORA managers can create accounts or reset passwords."
      deleteWarning={(row) =>
        `${row.full_name} will be deactivated, not erased — their name stays on the proposals, reports and consultations they touched. They will no longer be able to sign in.`
      }
    />
  );
}
