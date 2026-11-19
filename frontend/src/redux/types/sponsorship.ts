import { RegistrationResponse, RegistrationFile, RegistrationCard } from "./registration";

export interface SponsorshipBenefit {
  id?: string;
  sponsorship_level_id?: string;
  title: string;
  description?: string;
  icon?: string;
  display_order?: number;
  created_at?: string;
  updated_at?: string;
}

export type SponsorshipLevelStatus = "DRAFT" | "PUBLISHED" | "UNPUBLISHED" | "ARCHIVED";

export interface SponsorshipLevelAvailability {
  status: "AVAILABLE" | "COMING_SOON" | "CLOSED" | "SOLD_OUT";
  label: string;
  is_open: boolean;
  remaining_capacity?: number | null;
}

export interface SponsorshipLevel {
  id: string;
  name: string;
  slug: string;
  description?: string;
  detailed_description?: string;
  icon: string;
  badge_text?: string;
  color_scheme?: string;
  amount: number;
  currency: string;
  payment_terms?: string;
  deposit_amount?: number;
  display_order: number;
  is_featured: boolean;
  status: SponsorshipLevelStatus;
  opening_date?: string | null;
  closing_date?: string | null;
  capacity?: number | null;
  benefits?: SponsorshipBenefit[];
  benefits_count?: number;
  active_application_count?: number;
  total_application_count?: number;
  application_count?: number;
  availability?: SponsorshipLevelAvailability;
  created_by?: string;
  updated_by?: string;
  created_at?: string;
  updated_at?: string;
}

export type PaymentStatus =
  | "NOT_PAID"
  | "PARTIALLY_PAID"
  | "PAID"
  | "PAYMENT_PENDING"
  | "PAYMENT_VERIFICATION_REQUIRED"
  | "REFUNDED";

export interface SponsorshipPayment {
  id: string;
  registration_id: string;
  sponsorship_level_id?: string;
  amount: number;
  currency: string;
  payment_method: string;
  transaction_reference?: string;
  payment_status: "PENDING" | "VERIFIED" | "REJECTED";
  receipt_url?: string;
  notes?: string;
  verifier?: {
    user_id: string;
    first_name?: string;
    last_name?: string;
    email: string;
  };
  verified_at?: string;
  created_at: string;
}

export interface SponsorshipApplication {
  id: string;
  reference_number: string;
  registration_card_id: string;
  form_id: string;
  form_version_id: string;
  version_number: number;
  status: "SUBMITTED" | "UNDER_REVIEW" | "APPROVED" | "REJECTED" | "CANCELLED";
  applicant_name?: string;
  applicant_email?: string;
  applicant_phone?: string;
  applicant_company?: string;
  notes?: string;
  sponsorship_level_id?: string;
  required_amount_snapshot?: number;
  currency_snapshot?: string;
  payment_terms_snapshot?: string;
  payment_status: PaymentStatus;
  payment_reference?: string;
  total_paid?: number;
  card?: RegistrationCard;
  sponsorshipLevel?: SponsorshipLevel;
  responses?: RegistrationResponse[];
  files?: RegistrationFile[];
  payments?: SponsorshipPayment[];
  reviewer?: {
    user_id: string;
    first_name?: string;
    last_name?: string;
    email: string;
  };
  reviewed_at?: string;
  submitted_at: string;
  created_at: string;
  updated_at: string;
}

export interface CreateSponsorshipLevelPayload {
  name: string;
  slug?: string;
  description?: string;
  detailed_description?: string;
  icon?: string;
  badge_text?: string;
  color_scheme?: string;
  amount: number;
  currency?: string;
  payment_terms?: string;
  deposit_amount?: number;
  display_order?: number;
  is_featured?: boolean;
  status?: SponsorshipLevelStatus;
  opening_date?: string | null;
  closing_date?: string | null;
  capacity?: number | null;
  benefits?: Array<{
    title: string;
    description?: string;
    icon?: string;
    display_order?: number;
  }>;
}

export interface UpdateSponsorshipLevelPayload extends Partial<CreateSponsorshipLevelPayload> {
  id: string;
}

export interface RecordPaymentPayload {
  amount: number;
  currency?: string;
  payment_method?: string;
  transaction_reference?: string;
  receipt_url?: string;
  notes?: string;
  auto_verify?: boolean;
}

