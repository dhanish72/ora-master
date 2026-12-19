import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api";
import type {
  Consultation,
  Engagement,
  Lead,
  OperationsOverview,
  Organisation,
  Paginated,
  Proposal,
  Report,
  Service,
} from "@/types/api";

export const useOperationsOverview = () =>
  useQuery({
    queryKey: ["ops-overview"],
    queryFn: async () => {
      const { data } = await api.get<OperationsOverview>("/delivery/overview/");
      return data;
    },
  });

export const useLeads = (status?: string) =>
  useQuery({
    queryKey: ["ops-leads", status ?? "all"],
    queryFn: async () => {
      const { data } = await api.get<Paginated<Lead>>("/crm/leads/", {
        params: status ? { status } : undefined,
      });
      return data.results;
    },
  });

export const useOrganisations = () =>
  useQuery({
    queryKey: ["ops-organisations"],
    queryFn: async () => {
      const { data } = await api.get<Paginated<Organisation>>("/auth/organisations/");
      return data.results;
    },
  });

export const useOpsConsultations = () =>
  useQuery({
    queryKey: ["ops-consultations"],
    queryFn: async () => {
      const { data } = await api.get<Paginated<Consultation>>("/crm/consultations/");
      return data.results;
    },
  });

export const useOpsProposals = () =>
  useQuery({
    queryKey: ["ops-proposals"],
    queryFn: async () => {
      const { data } = await api.get<Paginated<Proposal>>("/delivery/proposals/");
      return data.results;
    },
  });

export const useOpsEngagements = () =>
  useQuery({
    queryKey: ["ops-engagements"],
    queryFn: async () => {
      const { data } = await api.get<Paginated<Engagement>>("/delivery/engagements/");
      return data.results;
    },
  });

export const useOpsReports = () =>
  useQuery({
    queryKey: ["ops-reports"],
    queryFn: async () => {
      const { data } = await api.get<Paginated<Report>>("/reports/reports/");
      return data.results;
    },
  });

export const useOpsServices = () =>
  useQuery({
    queryKey: ["ops-services"],
    queryFn: async () => {
      const { data } = await api.get<Paginated<Service>>("/catalog/services/");
      return data.results;
    },
  });

export function useUpdateLeadStatus() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ uuid, status }: { uuid: string; status: string }) => {
      const { data } = await api.patch<Lead>(`/crm/leads/${uuid}/`, { status });
      return data;
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["ops-leads"] });
      void client.invalidateQueries({ queryKey: ["ops-overview"] });
    },
  });
}

export function useSendProposal() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (uuid: string) => {
      const { data } = await api.post<Proposal>(`/delivery/proposals/${uuid}/send/`);
      return data;
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["ops-proposals"] });
      void client.invalidateQueries({ queryKey: ["ops-overview"] });
    },
  });
}

export function usePublishReport() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (uuid: string) => {
      const { data } = await api.post<Report>(`/reports/reports/${uuid}/publish/`);
      return data;
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["ops-reports"] });
      void client.invalidateQueries({ queryKey: ["ops-overview"] });
    },
  });
}

export function useUpdateMilestone() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ uuid, status }: { uuid: string; status: string }) => {
      const { data } = await api.patch(`/delivery/milestones/${uuid}/`, { status });
      return data;
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["ops-engagements"] });
      void client.invalidateQueries({ queryKey: ["ops-overview"] });
    },
  });
}

export function useToggleServicePublished() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ slug, isPublished }: { slug: string; isPublished: boolean }) => {
      const { data } = await api.patch<Service>(`/catalog/services/${slug}/`, {
        is_published: isPublished,
      });
      return data;
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["ops-services"] });
      void client.invalidateQueries({ queryKey: ["services"] });
    },
  });
}
