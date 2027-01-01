import { baseApi } from "../baseApi";

export type PublicBranding = {
  primary_hex: string;
  accent_hex: string;
  logo_attachment_id: string | null;
  logo_file_path: string | null;
  /** Home page hero background image (null = plain hero). */
  hero_image_attachment_id: string | null;
  hero_image_file_path: string | null;
  system_name_en: string | null;
  system_name_am: string | null;
  hero_tagline_en: string | null;
  hero_tagline_am: string | null;
  hero_badge_en: string | null;
  hero_badge_am: string | null;
  hero_description_en: string | null;
  hero_description_am: string | null;
  /** Public contact details (Help & Contact page, footer). Null = hidden. */
  contact_email: string | null;
  contact_phone: string | null;
  contact_address_en: string | null;
  contact_address_am: string | null;
  updated_at: string | null;
};

export type UpdateBrandingBody = {
  primary_hex?: string;
  accent_hex?: string;
  logo_attachment_id?: string | null;
  hero_image_attachment_id?: string | null;
  system_name_en?: string | null;
  system_name_am?: string | null;
  hero_tagline_en?: string | null;
  hero_tagline_am?: string | null;
  hero_badge_en?: string | null;
  hero_badge_am?: string | null;
  hero_description_en?: string | null;
  hero_description_am?: string | null;
  contact_email?: string | null;
  contact_phone?: string | null;
  contact_address_en?: string | null;
  contact_address_am?: string | null;
};

export const brandingApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPublicBranding: builder.query<
      { success: boolean; data: PublicBranding },
      void
    >({
      query: () => "/system-branding/public",
      providesTags: [{ type: "Branding", id: "PUBLIC" }],
    }),
    updateBranding: builder.mutation<
      { success: boolean; message?: string; data: PublicBranding },
      UpdateBrandingBody
    >({
      query: (body) => ({
        url: "/system-branding",
        method: "PUT",
        body,
      }),
      invalidatesTags: [{ type: "Branding", id: "PUBLIC" }],
    }),
  }),
  overrideExisting: false,
});

export const { useGetPublicBrandingQuery, useUpdateBrandingMutation } =
  brandingApi;
