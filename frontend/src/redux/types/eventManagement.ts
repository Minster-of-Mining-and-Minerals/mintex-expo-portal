export type EventStatus =
  | "DRAFT"
  | "PUBLISHED"
  | "UNPUBLISHED"
  | "COMPLETED"
  | "CANCELLED"
  | "ARCHIVED";

export interface EventDayItem {
  id: string;
  event_id?: string;
  day_number: number;
  date: string;
  title: string;
  theme?: string;
  description?: string;
  is_active?: boolean;
}

export interface EventVenueItem {
  id: string;
  event_id?: string;
  name: string;
  code?: string;
  floor?: string;
  capacity?: number;
  description?: string;
  is_active?: boolean;
}

export interface EventEditionItem {
  event_id: string;
  title: string;
  slug: string;
  edition: string;
  short_description?: string;
  description?: string;
  banner_url?: string;
  logo_url?: string;
  venue?: string;
  location?: string;
  address?: string;
  organizer?: string;
  website?: string;
  contact_email?: string;
  contact_phone?: string;
  start_date: string;
  end_date: string;
  start_time: string;
  end_time: string;
  timezone: string;
  status: EventStatus;
  is_company_registration_open: boolean;
  is_sponsorship_open: boolean;
  is_visitor_registration_open: boolean;
  is_active?: boolean;
  days?: EventDayItem[];
  venues?: EventVenueItem[];
  stats?: {
    programsCount: number;
    slotsCount: number;
    allocatedSlotsCount: number;
    availableSlotsCount: number;
  };
  created_at?: string;
  updated_at?: string;
}

export interface ProgramCategoryItem {
  id: string;
  name: string;
  slug: string;
  description?: string;
  icon: string;
  color_code: string;
  display_order: number;
  is_active?: boolean;
}

export interface SpeakerItem {
  id: string;
  name: string;
  slug: string;
  photo_url?: string;
  job_title?: string;
  organization?: string;
  biography?: string;
  country?: string;
  email?: string;
  linkedin_url?: string;
  twitter_url?: string;
  website_url?: string;
  expertise_areas?: string[];
  category: string;
  is_featured: boolean;
  display_order: number;
  status: "ACTIVE" | "INACTIVE";
  programs?: EventProgramItem[];
  created_at?: string;
  updated_at?: string;
}

export interface EventProgramItem {
  id: string;
  event_id: string;
  event_day_id: string;
  category_id?: string;
  venue_id?: string;
  title: string;
  short_description?: string;
  detailed_description?: string;
  start_time: string;
  end_time: string;
  stage_or_area?: string;
  responsible_organizer?: string;
  banner_url?: string;
  display_order: number;
  publication_status: "DRAFT" | "PUBLISHED" | "CANCELLED";
  conflict_override_notes?: string;
  category?: ProgramCategoryItem;
  venue?: EventVenueItem;
  speakers?: SpeakerItem[];
  day?: EventDayItem;
  created_at?: string;
  updated_at?: string;
}

export interface ExhibitionAreaItem {
  id: string;
  event_id: string;
  name: string;
  code?: string;
  description?: string;
  floor?: string;
  capacity?: number;
  display_order: number;
  status: string;
  stats?: {
    totalSlots: number;
    allocatedSlots: number;
    availableSlots: number;
  };
}

export type SlotStatus =
  | "AVAILABLE"
  | "RESERVED"
  | "ALLOCATED"
  | "OCCUPIED"
  | "UNAVAILABLE"
  | "MAINTENANCE";

export interface ExhibitionSlotItem {
  id: string;
  event_id: string;
  exhibition_area_id: string;
  slot_code: string;
  slot_name: string;
  dimensions: string;
  area_sqm: number;
  slot_type: string;
  price: number;
  currency: string;
  description?: string;
  status: SlotStatus;
  grid_x: number;
  grid_y: number;
  width: number;
  height: number;
  area?: ExhibitionAreaItem;
  allocation?: {
    id: string;
    company_name: string;
    allocation_status: string;
    allocated_at: string;
    registration?: {
      id: string;
      applicant_company: string;
      applicant_name: string;
      applicant_email: string;
    };
  };
}

export interface CompanyPromotedProductItem {
  id: string;
  company_profile_id: string;
  name: string;
  description?: string;
  category?: string;
  images?: string[];
  specifications?: Record<string, any>;
  promotional_info?: string;
  inquiry_url?: string;
  is_featured: boolean;
  display_order: number;
  status: string;
}

export interface CompanyActivityItem {
  id: string;
  event_id: string;
  company_profile_id: string;
  event_day_id: string;
  program_id?: string;
  title: string;
  activity_type: string;
  description?: string;
  start_time: string;
  end_time: string;
  location?: string;
  status: string;
  day?: EventDayItem;
}

export interface CompanyExhibitionProfileItem {
  id: string;
  event_id: string;
  registration_id: string;
  company_name: string;
  slug: string;
  description?: string;
  logo_url?: string;
  cover_image_url?: string;
  business_category?: string;
  country?: string;
  website?: string;
  email?: string;
  phone?: string;
  social_links?: Record<string, string>;
  publication_status: "DRAFT" | "PENDING_REVIEW" | "APPROVED" | "REJECTED" | "ARCHIVED";
  is_featured: boolean;
  qr_code_token?: string;
  registration?: {
    id?: string;
    applicant_company?: string;
    applicant_name?: string;
    applicant_email?: string;
    exhibitionAllocation?: {
      slot?: {
        slot_code: string;
        slot_name: string;
        area?: { name: string };
      };
    };
  };
  booth?: {
    slot_code: string;
    slot_name: string;
    area_name: string;
    dimensions: string;
    area_sqm?: number;
    floor: string;
    slot_type?: string;
  } | null;
  products?: CompanyPromotedProductItem[];
  activities?: CompanyActivityItem[];
}

export interface PublicEventOverview {
  event: EventEditionItem;
  countdown: {
    target_datetime: string;
    end_datetime?: string;
    timezone: string;
  };
  days: EventDayItem[];
  stats: {
    totalDays: number;
    totalSpeakers: number;
    totalExhibitors: number;
    totalPrograms: number;
  };
}
