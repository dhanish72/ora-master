import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api";
import type { Paginated, PracticeArea, Service } from "@/types/api";

export function usePracticeAreas() {
  return useQuery({
    queryKey: ["practice-areas"],
    queryFn: async () => {
      const { data } = await api.get<Paginated<PracticeArea>>("/catalog/practice-areas/");
      return data.results;
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useServices(filters: { area?: string; model?: string } = {}) {
  return useQuery({
    queryKey: ["services", filters.area ?? "all", filters.model ?? "all"],
    queryFn: async () => {
      const params: Record<string, string> = {};
      if (filters.area) params.practice_area__slug = filters.area;
      if (filters.model) params.engagement_model = filters.model;
      const { data } = await api.get<Paginated<Service>>("/catalog/services/", { params });
      return data.results;
    },
    staleTime: 5 * 60 * 1000,
  });
}
