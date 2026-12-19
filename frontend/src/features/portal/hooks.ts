import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api";
import type {
  ClientDashboard,
  Consultation,
  Contract,
  Engagement,
  Invoice,
  Paginated,
  Proposal,
  Report,
} from "@/types/api";

function listQuery<T>(key: string, url: string) {
  return {
    queryKey: [key],
    queryFn: async () => {
      const { data } = await api.get<Paginated<T>>(url);
      return data.results;
    },
  };
}

export const useClientDashboard = () =>
  useQuery({
    queryKey: ["client-dashboard"],
    queryFn: async () => {
      const { data } = await api.get<ClientDashboard>("/delivery/dashboard/");
      return data;
    },
  });

export const useEngagements = () =>
  useQuery(listQuery<Engagement>("engagements", "/delivery/engagements/"));

export const useProposals = () => useQuery(listQuery<Proposal>("proposals", "/delivery/proposals/"));

export const useContracts = () => useQuery(listQuery<Contract>("contracts", "/delivery/contracts/"));

export const useInvoices = () => useQuery(listQuery<Invoice>("invoices", "/delivery/invoices/"));

export const useReports = () => useQuery(listQuery<Report>("reports", "/reports/reports/"));

export const useConsultations = () =>
  useQuery(listQuery<Consultation>("consultations", "/crm/consultations/"));

export function useProposalResponse() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({
      uuid,
      action,
      note,
    }: {
      uuid: string;
      action: "accept" | "decline";
      note?: string;
    }) => {
      const { data } = await api.post<Proposal>(`/delivery/proposals/${uuid}/${action}/`, { note });
      return data;
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["proposals"] });
      void client.invalidateQueries({ queryKey: ["client-dashboard"] });
    },
  });
}

export function useRequestConsultation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { subject: string; agenda: string }) => {
      const { data } = await api.post<Consultation>("/crm/consultations/", payload);
      return data;
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["consultations"] });
    },
  });
}

export function useCreateShareLink() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { report: string; label?: string; expires_at?: string | null }) => {
      const { data } = await api.post("/reports/share-links/", payload);
      return data as { share_url: string; token: string };
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["share-links"] });
    },
  });
}
