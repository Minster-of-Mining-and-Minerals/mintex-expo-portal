import { baseApi } from "../baseApi";
import type { IssueCategory } from "../types/issue";

export type CreateIssueCategoryPayload = {
  name: string;
  code: string;
  description?: string;
  is_active?: boolean;
  sort_order?: number;
};

export const issueCategoryApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getIssueCategories: builder.query<
      IssueCategory[],
      { is_active?: boolean } | void
    >({
      query: (params) => ({
        url: "/issue-categories",
        params: params || {},
      }),
      transformResponse: (response: { data: IssueCategory[] }) =>
        response.data ?? [],
      providesTags: ["IssueCategory"],
    }),

    getIssueCategoryById: builder.query<IssueCategory, string>({
      query: (id) => `/issue-categories/${id}`,
      transformResponse: (response: { data: IssueCategory }) => response.data,
      providesTags: (_r, _e, id) => [{ type: "IssueCategory", id }],
    }),

    createIssueCategory: builder.mutation<
      IssueCategory,
      CreateIssueCategoryPayload
    >({
      query: (body) => ({ url: "/issue-categories", method: "POST", body }),
      transformResponse: (response: { data: IssueCategory }) => response.data,
      invalidatesTags: ["IssueCategory"],
    }),

    updateIssueCategory: builder.mutation<
      IssueCategory,
      { id: string; data: Partial<CreateIssueCategoryPayload> }
    >({
      query: ({ id, data }) => ({
        url: `/issue-categories/${id}`,
        method: "PUT",
        body: data,
      }),
      transformResponse: (response: { data: IssueCategory }) => response.data,
      invalidatesTags: ["IssueCategory"],
    }),

    deleteIssueCategory: builder.mutation<{ message: string }, string>({
      query: (id) => ({ url: `/issue-categories/${id}`, method: "DELETE" }),
      invalidatesTags: ["IssueCategory"],
    }),

    reorderIssueCategories: builder.mutation<
      IssueCategory[],
      { items: { issue_category_id: string; sort_order: number }[] }
    >({
      query: (body) => ({
        url: "/issue-categories/reorder",
        method: "POST",
        body,
      }),
      transformResponse: (response: { data: IssueCategory[] }) =>
        response.data ?? [],
      invalidatesTags: ["IssueCategory"],
    }),
  }),
});

export const {
  useGetIssueCategoriesQuery,
  useGetIssueCategoryByIdQuery,
  useCreateIssueCategoryMutation,
  useUpdateIssueCategoryMutation,
  useDeleteIssueCategoryMutation,
  useReorderIssueCategoriesMutation,
} = issueCategoryApi;
