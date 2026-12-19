import { Badge } from "@/components/ui/Badge";
import type { Column } from "@/components/ui/DataTable";
import { AdminScreen } from "@/features/admin/AdminScreen";
import {
  practiceAreaFields,
  practiceAreaResource,
  serviceFields,
  serviceMilestoneFields,
  serviceMilestoneResource,
  serviceResource,
} from "@/features/admin/registry";
import type { PracticeArea, Service, ServiceMilestone } from "@/types/api";

const MANAGER_ONLY = "Catalogue copy appears on the public website, so only ORA managers can change it.";

export function AdminPracticeAreas() {
  const columns: Array<Column<PracticeArea>> = [
    {
      key: "name",
      header: "Practice area",
      cell: (row) => (
        <>
          <p className="font-medium text-navy-900">
            <span className="text-steel-500">{row.code}</span> {row.name}
          </p>
          <p className="mt-0.5 max-w-lg text-xs text-steel-500">{row.summary}</p>
        </>
      ),
    },
    { key: "slug", header: "Slug", cell: (row) => <code className="text-xs text-steel-600">{row.slug}</code> },
    {
      key: "services",
      header: "Services",
      align: "right",
      cell: (row) => <span className="tabular-nums text-steel-700">{row.service_count}</span>,
    },
    { key: "order", header: "Order", align: "right", cell: (row) => <span className="tabular-nums text-steel-600">{row.display_order}</span> },
    {
      key: "published",
      header: "Visibility",
      align: "right",
      cell: (row) => (
        <Badge tone={row.is_published ? "success" : "neutral"}>
          {row.is_published ? "Public" : "Draft"}
        </Badge>
      ),
    },
  ];

  return (
    <AdminScreen
      resource={practiceAreaResource}
      fields={practiceAreaFields}
      columns={columns}
      title="Practice areas"
      singular="Practice area"
      description="The six advisory pillars the public services page is built from."
      searchKeys={["name", "code", "summary"]}
      readOnlyNote={MANAGER_ONLY}
      deleteWarning={(row) =>
        row.service_count > 0
          ? `"${row.name}" still has ${row.service_count} service${
              row.service_count === 1 ? "" : "s"
            } attached, so the delete will be refused. Move or delete those services first — or just unpublish this area to take it off the website.`
          : `"${row.name}" has no services attached and will be removed. Unpublish it instead if you only want it off the website.`
      }
    />
  );
}

export function AdminServices() {
  const columns: Array<Column<Service>> = [
    {
      key: "title",
      header: "Service",
      cell: (row) => (
        <>
          <p className="font-medium text-navy-900">{row.title}</p>
          <p className="mt-0.5 max-w-lg text-xs text-steel-500">{row.summary}</p>
        </>
      ),
    },
    { key: "area", header: "Practice area", cell: (row) => <span className="text-sm text-steel-700">{row.practice_area.name}</span> },
    { key: "model", header: "Model", cell: (row) => <Badge tone="neutral">{row.engagement_model_display}</Badge> },
    { key: "timeline", header: "Timeline", cell: (row) => <span className="text-sm text-steel-600">{row.typical_timeline || "—"}</span> },
    {
      key: "detail",
      header: "Detail",
      align: "right",
      cell: (row) => (
        <span className="text-xs text-steel-600">
          {row.deliverables.length} deliverable{row.deliverables.length === 1 ? "" : "s"} ·{" "}
          {row.milestones.length} milestone{row.milestones.length === 1 ? "" : "s"}
        </span>
      ),
    },
    {
      key: "published",
      header: "Visibility",
      align: "right",
      cell: (row) => (
        <Badge tone={row.is_published ? "success" : "neutral"}>
          {row.is_published ? "Public" : "Draft"}
        </Badge>
      ),
    },
  ];

  return (
    <AdminScreen
      resource={serviceResource}
      fields={serviceFields}
      columns={columns}
      title="Services"
      singular="Service"
      description="Every offering ORA sells, including the deliverables quoted in proposals."
      searchKeys={["title", "summary"]}
      readOnlyNote={MANAGER_ONLY}
      deleteWarning={(row) =>
        `"${row.title}" and its ${row.milestones.length} template milestone${
          row.milestones.length === 1 ? "" : "s"
        } will be removed. Proposals, leads and engagements that reference it keep their records but lose the link.`
      }
    />
  );
}

export function AdminServiceMilestones() {
  const columns: Array<Column<ServiceMilestone>> = [
    {
      key: "name",
      header: "Milestone",
      cell: (row) => (
        <>
          <p className="font-medium text-navy-900">{row.name}</p>
          {row.description && <p className="mt-0.5 max-w-lg text-xs text-steel-500">{row.description}</p>}
        </>
      ),
    },
    { key: "order", header: "Order", align: "right", cell: (row) => <span className="tabular-nums text-steel-600">{row.display_order}</span> },
    {
      key: "duration",
      header: "Typical duration",
      align: "right",
      cell: (row) => (
        <span className="text-sm text-steel-600">
          {row.typical_duration_days ? `${row.typical_duration_days} days` : "—"}
        </span>
      ),
    },
  ];

  return (
    <AdminScreen
      resource={serviceMilestoneResource}
      fields={serviceMilestoneFields}
      columns={columns}
      title="Template milestones"
      singular="Template milestone"
      description="The stage templates copied onto an engagement by Seed milestones."
      searchKeys={["name", "description"]}
      readOnlyNote={MANAGER_ONLY}
    />
  );
}
