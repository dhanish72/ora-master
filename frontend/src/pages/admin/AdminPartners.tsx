import { Badge } from "@/components/ui/Badge";
import type { Column } from "@/components/ui/DataTable";
import { AdminScreen } from "@/features/admin/AdminScreen";
import { partnerFields, partnerResource } from "@/features/admin/registry";
import type { Partner } from "@/types/api";

/**
 * Partner logos, kept for flyers and event material.
 *
 * A partner is not an Organisation: it has no engagements, invoices or
 * users, and nothing in the CRM points at one. It is a logo and a line of
 * credit, which is why it lives on its own screen.
 */
export function AdminPartners() {
  const columns: Array<Column<Partner>> = [
    {
      key: "logo",
      header: "Logo",
      cell: (row) =>
        row.logo ? (
          <img
            src={row.logo}
            alt=""
            className="h-9 max-w-[140px] object-contain object-left"
            loading="lazy"
          />
        ) : (
          <span className="text-xs text-steel-400">No logo</span>
        ),
    },
    {
      key: "name",
      header: "Partner",
      cell: (row) => (
        <>
          <p className="font-medium text-navy-900">{row.name}</p>
          {row.blurb && <p className="mt-0.5 max-w-lg text-xs text-steel-500">{row.blurb}</p>}
        </>
      ),
    },
    {
      key: "type",
      header: "Type",
      cell: (row) => <Badge tone="neutral">{row.partner_type_display}</Badge>,
    },
    {
      key: "website",
      header: "Website",
      cell: (row) =>
        row.website ? (
          <a
            href={row.website}
            target="_blank"
            rel="noreferrer noopener"
            className="text-sm text-navy-700 underline underline-offset-2 hover:text-navy-900"
          >
            {row.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}
          </a>
        ) : (
          <span className="text-sm text-steel-400">—</span>
        ),
    },
    {
      key: "order",
      header: "Order",
      align: "right",
      cell: (row) => <span className="tabular-nums text-steel-600">{row.display_order}</span>,
    },
    {
      key: "active",
      header: "Status",
      align: "right",
      cell: (row) => (
        <Badge tone={row.is_active ? "success" : "neutral"}>
          {row.is_active ? "Current" : "Past"}
        </Badge>
      ),
    },
  ];

  return (
    <AdminScreen
      resource={partnerResource}
      fields={partnerFields}
      columns={columns}
      title="Partners"
      singular="Partner"
      description="Logos and credit lines for the organisations ORA names on flyers and event material."
      searchKeys={["name", "blurb"]}
      readOnlyNote="Partner logos appear on published material, so only ORA managers can change them."
      // logo_filename is the stored name; the logo URL itself is signed and
      // expires, so it is no use as a label.
      currentFileName={(row) => row.logo_filename || null}
      deleteWarning={(row) =>
        `"${row.name}" and its logo will be removed for good. If the partnership has simply ended, clear "Currently a partner" instead — that keeps the logo for material already printed.`
      }
    />
  );
}
