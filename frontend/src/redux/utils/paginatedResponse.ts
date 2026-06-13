import type { PaginatedMeta, PaginatedResponse } from "../types/pagination";

export function transformPaginated<T>(
  response: { data?: T[]; meta?: PaginatedMeta | unknown },
  fallbackLimit = 10
): PaginatedResponse<T> {
  const data = response.data ?? [];
  const meta = response.meta as PaginatedMeta | undefined;
  return {
    data,
    meta: meta ?? {
      page: 1,
      limit: fallbackLimit,
      total: data.length,
      totalPages: 1,
    },
  };
}

/** For dropdowns/modals that need a large unpaginated slice */
export const LIST_ALL_PARAMS = { page: 1, limit: 500 } as const;
