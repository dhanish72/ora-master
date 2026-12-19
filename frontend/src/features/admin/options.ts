import { useQuery } from "@tanstack/react-query";

import type { Choice } from "@/components/ui/Form";
import { api } from "@/lib/api";
import type {
  Contract,
  Lead,
  Engagement,
  Organisation,
  PracticeArea,
  Paginated,
  Proposal,
  Service,
  User,
} from "@/types/api";

/** Which lookup list a reference field draws its options from. */
export type RefSource =
  | "organisation"
  | "staff"
  | "practiceArea"
  | "service"
  | "engagement"
  | "contract"
  | "proposal"
  | "consultation"
  | "lead";

interface ConsultationOption {
  uuid: string;
  subject: string;
  organisation_name: string;
}

async function page<T>(path: string, params?: Record<string, unknown>): Promise<T[]> {
  const { data } = await api.get<Paginated<T> | T[]>(path, {
    params: { page_size: 200, ...params },
  });
  return Array.isArray(data) ? data : data.results;
}

const LOADERS: Record<RefSource, () => Promise<Choice[]>> = {
  organisation: async () =>
    (await page<Organisation>("/auth/organisations/")).map((row) => ({
      value: row.uuid,
      label: row.name,
    })),
  staff: async () =>
    // Clients share this endpoint, so filter to the ORA roles the API accepts
    // for consultant and owner fields.
    (await page<User>("/auth/users/", { is_active: true }))
      .filter((row) => row.is_ora_staff)
      .map((row) => ({ value: row.uuid, label: `${row.full_name} — ${row.role_display}` })),
  practiceArea: async () =>
    (await page<PracticeArea>("/catalog/practice-areas/")).map((row) => ({
      value: row.uuid,
      label: `${row.code} · ${row.name}`,
    })),
  service: async () =>
    (await page<Service>("/catalog/services/")).map((row) => ({
      value: row.uuid,
      label: row.title,
    })),
  engagement: async () =>
    (await page<Engagement>("/delivery/engagements/")).map((row) => ({
      value: row.uuid,
      label: `${row.reference} — ${row.title}`,
    })),
  contract: async () =>
    (await page<Contract>("/delivery/contracts/")).map((row) => ({
      value: row.uuid,
      label: `${row.reference} — ${row.title}`,
    })),
  proposal: async () =>
    (await page<Proposal>("/delivery/proposals/")).map((row) => ({
      value: row.uuid,
      label: `${row.reference} — ${row.title}`,
    })),
  consultation: async () =>
    (await page<ConsultationOption>("/crm/consultations/")).map((row) => ({
      value: row.uuid,
      label: `${row.subject} — ${row.organisation_name}`,
    })),
  lead: async () =>
    (await page<Lead>("/crm/leads/")).map((row) => ({
      value: row.uuid,
      label: `${row.contact_name}${row.company_name ? ` — ${row.company_name}` : ""}`,
    })),
};

/**
 * Options for one reference field, cached across screens.
 *
 * `enabled` keeps the request out of the way until a form actually opens:
 * a list screen does not need the lookups its editor will use.
 */
export function useRefOptions(source: RefSource, enabled: boolean) {
  return useQuery({
    queryKey: ["admin-options", source],
    enabled,
    staleTime: 5 * 60 * 1000,
    queryFn: LOADERS[source],
  });
}
