import { baseApi } from "../baseApi";
import type { HeroTitleSize } from "@/features/public-portal/home/heroTitleSize";

/** A slide of the public home page hero (image or video), managed in Settings › Branding › Home page hero. */
export type HeroSlide = {
  slide_id: string;
  media_type: "IMAGE" | "VIDEO";
  media_attachment_id: string | null;
  media_file_path: string | null;
  /** SM | MD | LG | XL (LG = original size) */
  title_size: HeroTitleSize;
  badge_en: string | null;
  badge_am: string | null;
  title_en: string | null;
  title_am: string | null;
  highlight_en: string | null;
  highlight_am: string | null;
  description_en: string | null;
  description_am: string | null;
  primary_label_en: string | null;
  primary_label_am: string | null;
  primary_url: string | null;
  secondary_label_en: string | null;
  secondary_label_am: string | null;
  secondary_url: string | null;
  sort_order: number;
  is_active: boolean;
  updated_at: string | null;
};

export type HeroSlidesPayload = {
  interval_seconds: number;
  slides: HeroSlide[];
};

export type HeroSlideBody = Partial<
  Omit<HeroSlide, "slide_id" | "media_file_path" | "sort_order" | "updated_at">
>;

const HERO_TAG = { type: "Branding" as const, id: "HERO_SLIDES" };

export const heroSlidesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    /** Public: active slides in order, for the home page. */
    getPublicHeroSlides: builder.query<{ success: boolean; data: HeroSlidesPayload }, void>({
      query: () => "/system-branding/hero-slides",
      providesTags: [HERO_TAG],
    }),
    /** Admin: every slide, active and hidden. */
    getAdminHeroSlides: builder.query<{ success: boolean; data: HeroSlidesPayload }, void>({
      query: () => "/system-branding/hero-slides/admin",
      providesTags: [HERO_TAG],
    }),
    createHeroSlide: builder.mutation<{ success: boolean; message?: string; data: HeroSlide }, HeroSlideBody>({
      query: (body) => ({ url: "/system-branding/hero-slides", method: "POST", body }),
      invalidatesTags: [HERO_TAG],
    }),
    updateHeroSlide: builder.mutation<
      { success: boolean; message?: string; data: HeroSlide },
      { id: string; body: HeroSlideBody }
    >({
      query: ({ id, body }) => ({ url: `/system-branding/hero-slides/${id}`, method: "PUT", body }),
      invalidatesTags: [HERO_TAG],
    }),
    deleteHeroSlide: builder.mutation<{ success: boolean; message?: string }, string>({
      query: (id) => ({ url: `/system-branding/hero-slides/${id}`, method: "DELETE" }),
      invalidatesTags: [HERO_TAG],
    }),
    reorderHeroSlides: builder.mutation<{ success: boolean; message?: string }, string[]>({
      query: (slide_ids) => ({ url: "/system-branding/hero-slides/order", method: "PUT", body: { slide_ids } }),
      invalidatesTags: [HERO_TAG],
    }),
    updateHeroSettings: builder.mutation<{ success: boolean; message?: string }, { interval_seconds: number }>({
      query: (body) => ({ url: "/system-branding/hero-slides/settings", method: "PUT", body }),
      invalidatesTags: [HERO_TAG],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetPublicHeroSlidesQuery,
  useGetAdminHeroSlidesQuery,
  useCreateHeroSlideMutation,
  useUpdateHeroSlideMutation,
  useDeleteHeroSlideMutation,
  useReorderHeroSlidesMutation,
  useUpdateHeroSettingsMutation,
} = heroSlidesApi;
