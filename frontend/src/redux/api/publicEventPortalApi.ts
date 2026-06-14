import { baseApi } from "../baseApi";
import type { PublicEventCatalogItem } from "../types/publicEventPortal";

export const publicEventPortalApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPublicEventsCatalog: builder.query<PublicEventCatalogItem[], void>({
      query: () => "/public/events",
      transformResponse: (response: { data: PublicEventCatalogItem[] }) =>
        response.data ?? [],
    }),
  }),
});

export const { useGetPublicEventsCatalogQuery } = publicEventPortalApi;
