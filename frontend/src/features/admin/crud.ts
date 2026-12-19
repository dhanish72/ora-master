import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api, toFormData } from "@/lib/api";
import type { Paginated } from "@/types/api";

/**
 * One admin resource described in a single place: where it lives, how a row
 * is addressed, and which other caches go stale when it changes.
 *
 * `lookup` matters because the API is not uniform — most viewsets key on
 * `uuid`, but the catalog is addressed by slug so public URLs stay readable.
 */
export interface Resource<T> {
  key: string;
  path: string;
  lookup: (row: T) => string;
  /** Extra query keys to refetch after a write, e.g. the ops overview tiles. */
  invalidates?: string[];
  /** Send multipart instead of JSON; required for the file-upload resources. */
  multipart?: boolean;
}

function useInvalidator(resource: Resource<unknown>) {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: [resource.key] });
    for (const key of resource.invalidates ?? []) {
      void client.invalidateQueries({ queryKey: [key] });
    }
  };
}

type Params = Record<string, string | number | boolean | undefined>;

/** Every row of a resource, with DRF's pagination unwrapped. */
export function useAdminList<T>(resource: Resource<T>, params?: Params, enabled = true) {
  return useQuery({
    queryKey: [resource.key, params ?? {}],
    enabled,
    queryFn: async () => {
      const { data } = await api.get<Paginated<T> | T[]>(resource.path, {
        params: { page_size: 200, ...params },
      });
      return Array.isArray(data) ? data : data.results;
    },
  });
}

function requestBody(resource: Resource<unknown>, payload: Record<string, unknown>) {
  if (!resource.multipart) return { body: payload as unknown, config: undefined };
  return {
    body: toFormData(payload) as unknown,
    // Let the browser set the multipart boundary; the client default is JSON.
    config: { headers: { "Content-Type": "multipart/form-data" } },
  };
}

export function useAdminCreate<T>(resource: Resource<T>) {
  const invalidate = useInvalidator(resource as Resource<unknown>);
  return useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const { body, config } = requestBody(resource as Resource<unknown>, payload);
      const { data } = await api.post<T>(resource.path, body, config);
      return data;
    },
    onSuccess: invalidate,
  });
}

export function useAdminUpdate<T>(resource: Resource<T>) {
  const invalidate = useInvalidator(resource as Resource<unknown>);
  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: Record<string, unknown> }) => {
      const { body, config } = requestBody(resource as Resource<unknown>, payload);
      const { data } = await api.patch<T>(`${resource.path}${id}/`, body, config);
      return data;
    },
    onSuccess: invalidate,
  });
}

export function useAdminDelete<T>(resource: Resource<T>) {
  const invalidate = useInvalidator(resource as Resource<unknown>);
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`${resource.path}${id}/`);
    },
    onSuccess: invalidate,
  });
}

/** A viewset's custom detail action, such as proposals/<id>/send/. */
export function useAdminAction<T>(resource: Resource<T>, action: string) {
  const invalidate = useInvalidator(resource as Resource<unknown>);
  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload?: Record<string, unknown> }) => {
      const { data } = await api.post<T>(`${resource.path}${id}/${action}/`, payload ?? {});
      return data;
    },
    onSuccess: invalidate,
  });
}
