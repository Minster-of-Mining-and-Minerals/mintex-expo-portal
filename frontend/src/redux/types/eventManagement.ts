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
  /** Registration holding this booth (exhibitor selected it on the form, awaiting review) */
  held_by?: {
    registration_id: string;
    reference_number: string;
    company_name: string;
    status: string;
  } | null;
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
    /** Approved registrations across all cards (added Dec 2026; may be missing on older APIs). */
    totalRegistered?: number;
    /** Approved sponsors. */
    totalSponsors?: number;
  };
}


// =================== Advanced Event Ecosystem Types ===================

export interface RegistrationEventPassItem {
  id: string;
  registration_id: string;
  event_id: string;
  participant_category: "VISITOR" | "EXHIBITOR" | "SPEAKER" | "SPONSOR" | "VIP" | "DELEGATE" | "STAFF";
  qr_token: string;
  badge_reference: string;
  access_level: "STANDARD" | "ALL_ACCESS" | "VIP" | "EXHIBITOR" | "MEDIA";
  status: "ACTIVE" | "SUSPENDED" | "REVOKED";
  issued_at: string;
  registration?: {
    id: string;
    reference_number: string;
    applicant_name: string;
    applicant_email: string;
    applicant_phone?: string;
    applicant_company?: string;
    status: string;
  };
  event?: {
    event_id: string;
    title: string;
    edition: string;
    start_date: string;
    end_date: string;
    venue: string;
    location?: string;
  };
  checkIns?: EventCheckInItem[];
}

export interface EventCheckInItem {
  id: string;
  event_id: string;
  pass_id: string;
  registration_id?: string;
  scanned_by?: string;
  entrance_name: string;
  scan_method: "QR" | "MANUAL";
  check_in_type: "CHECK_IN" | "CHECK_OUT";
  check_in_time: string;
  notes?: string;
  device_info?: string;
  pass?: RegistrationEventPassItem;
  scanner?: {
    user_id: string;
    first_name: string;
    last_name: string;
    email: string;
  };
}

export interface AttendanceStatsData {
  totalApprovedRegistrations: number;
  totalPassesIssued: number;
  totalCheckInScans: number;
  uniqueAttendeesCheckedIn: number;
  remainingAttendees: number;
  checkInRate: number;
  byCategory: { category: string; count: number }[];
  byEntrance: { entrance: string; count: number }[];
}

export interface B2BMeetingItem {
  id: string;
  event_id: string;
  requester_registration_id: string;
  requester_company_name?: string;
  requester_contact_name?: string;
  requester_email?: string;
  target_registration_id: string;
  target_company_name?: string;
  target_contact_name?: string;
  target_email?: string;
  title: string;
  purpose?: string;
  status: "PENDING" | "ACCEPTED" | "REJECTED" | "RESCHEDULED" | "CANCELLED" | "COMPLETED";
  meeting_date?: string;
  start_time?: string;
  end_time?: string;
  duration_minutes: number;
  location_type: "BOOTH" | "MEETING_ROOM" | "BUSINESS_HALL" | "VIRTUAL";
  location_details?: string;
  response_notes?: string;
  created_at: string;
  requesterRegistration?: {
    id: string;
    applicant_company: string;
    applicant_name: string;
    applicant_email: string;
  };
  targetRegistration?: {
    id: string;
    applicant_company: string;
    applicant_name: string;
    applicant_email: string;
  };
  venue?: EventVenueItem;
  slot?: ExhibitionSlotItem;
}

export interface B2BAnalyticsData {
  totalRequests: number;
  confirmedMeetings: number;
  completedMeetings: number;
  pendingMeetings: number;
  rejectedMeetings: number;
  acceptanceRate: number;
  participatingCompaniesEstimate: number;
  byDate: { date: string; count: number }[];
}

export interface EventNotificationItem {
  id: string;
  event_id?: string;
  title: string;
  message: string;
  type: "REGISTRATION" | "SPONSORSHIP" | "EXHIBITION_SLOT" | "B2B_MEETING" | "SCHEDULE_CHANGE" | "ANNOUNCEMENT" | "SESSION_REMINDER";
  priority: "LOW" | "NORMAL" | "HIGH" | "URGENT";
  channel: "IN_APP" | "EMAIL" | "SMS" | "PUSH";
  is_read: boolean;
  read_at?: string;
  created_at: string;
}

export interface PublicFloorPlanArea {
  id: string;
  name: string;
  code: string;
  floor: string;
  description?: string;
  total_slots: number;
  available_slots: number;
  allocated_slots: number;
  slots: {
    id: string;
    slot_code: string;
    slot_name: string;
    dimensions: string;
    area_sqm: number;
    status: "AVAILABLE" | "ALLOCATED" | "RESERVED" | "OCCUPIED";
    slot_type: string;
    grid_x?: number;
    grid_y?: number;
    width?: number;
    height?: number;
    price_amount?: number | string | null;
    currency?: string;
    company?: {
      company_name: string;
      slug?: string;
      logo_url?: string;
      business_category?: string;
      description?: string;
      country?: string;
      featured_products?: { id: string; name: string; description?: string; images?: string[] }[];
    } | null;
  }[];
}

export interface PublicFloorPlanData {
  event: {
    id: string;
    title: string;
    edition: string;
    venue: string;
  };
  areas: PublicFloorPlanArea[];
  /** Registration card whose form has a "Booth" field; null while booth selection is closed */
  booking_card?: { slug: string; title: string } | null;
  facilities: {
    id: string;
    name: string;
    type: string;
    floor: string;
  }[];
}

export interface UnifiedEventAnalyticsData {
  registrations: {
    total: number;
    approved: number;
    underReview: number;
    rejected: number;
    approvalRate: number;
  };
  attendance: {
    passesIssued: number;
    totalScans: number;
    uniqueCheckedIn: number;
    remaining: number;
    checkInRate: number;
    byCategory: { category: string; count: number }[];
    byEntrance: { entrance: string; count: number }[];
  };
  exhibition: {
    totalSlots: number;
    allocatedSlots: number;
    availableSlots: number;
    reservedSlots: number;
    occupancyRate: number;
  };
  programs: {
    totalPrograms: number;
    totalSpeakers: number;
    byCategory: { categoryName: string; color: string; count: number }[];
  };
  b2b: {
    totalRequests: number;
    confirmed: number;
    completed: number;
    pending: number;
    acceptanceRate: number;
  };
}

export interface OperationsOverviewData {
  event: {
    id: string;
    title: string;
    edition: string;
    status: string;
    venue: string;
    startDate: string;
    endDate: string;
    daysCount: number;
  };
  attendance: {
    totalApprovedRegistrations: number;
    totalPassesIssued: number;
    totalCheckInScans: number;
    totalCheckOutScans: number;
    uniqueAttendeesCheckedIn: number;
    attendanceRate: number;
    entranceBreakdown: { entrance: string; count: number }[];
    recentScans: {
      id: string;
      attendeeName: string;
      company: string | null;
      category: string;
      entrance: string;
      type: string;
      time: string;
    }[];
  };
  exhibition: {
    totalSlots: number;
    allocatedSlots: number;
    availableSlots: number;
    reservedSlots: number;
    occupancyRate: number;
    recentAllocations: {
      id: string;
      slotCode?: string;
      companyName?: string;
      allocatedAt: string;
    }[];
  };
  programs: {
    totalSessions: number;
    liveNow: number;
    upcoming: number;
    completed: number;
    liveSessions: {
      id: string;
      title: string;
      time: string;
      room?: string;
      speakers?: string;
    }[];
  };
  b2b: {
    total: number;
    pending: number;
    confirmed: number;
    completed: number;
    cancelled: number;
  };
  alerts: {
    id: string;
    severity: "INFO" | "WARNING" | "CRITICAL";
    title: string;
    message: string;
  }[];
}

export interface SponsorBenefitFulfillmentItem {
  id: string;
  event_id: string;
  registration_id: string;
  sponsorship_level_id?: string;
  sponsor_name: string;
  benefit_name: string;
  benefit_category: "BRANDING" | "BOOTH" | "SPEAKING" | "PROMOTION" | "PASSES" | "OTHER";
  assigned_to_user_id?: string;
  deadline_date?: string;
  status: "PENDING" | "IN_PROGRESS" | "SUBMITTED_FOR_REVIEW" | "VERIFIED" | "COMPLETED" | "CANCELLED";
  evidence_url?: string;
  evidence_notes?: string;
  verified_by_user_id?: string;
  verified_at?: string;
  notes?: string;
  created_at: string;
  event?: { event_id: string; title: string; edition: string };
  registration?: { id: string; applicant_company?: string; applicant_name?: string; status: string };
  assignedTo?: { user_id: string; name: string; email: string };
  verifiedBy?: { user_id: string; name: string; email: string };
}

export interface SponsorFulfillmentStatsData {
  total: number;
  completed: number;
  inProgress: number;
  pending: number;
  overdue: number;
  completionRate: number;
}

export interface EventFeedbackItem {
  id: string;
  event_id: string;
  feedback_type: "ATTENDEE" | "SESSION" | "EXHIBITOR" | "SPONSOR";
  session_id?: string;
  registration_id?: string;
  rating_overall: number;
  rating_registration?: number;
  rating_venue?: number;
  rating_organization?: number;
  rating_content?: number;
  rating_networking?: number;
  comments?: string;
  suggestions?: string;
  submitted_by_name?: string;
  submitted_by_email?: string;
  created_at: string;
  event?: { event_id: string; title: string; edition: string };
  session?: { id: string; title: string; start_time: string; end_time: string };
}

export interface EventFeedbackStatsData {
  totalResponses: number;
  averageOverall: number;
  satisfactionRate: number;
  breakdown: {
    registration?: string | null;
    venue?: string | null;
    organization?: string | null;
    content?: string | null;
    networking?: string | null;
  };
}

export interface ExecutivePostEventReportData {
  event: {
    title: string;
    edition: string;
    startDate: string;
    endDate: string;
    venue: string;
  };
  metrics: {
    totalRegistrations: number;
    approvedRegistrations: number;
    totalPassesIssued: number;
    uniqueAttendeesCheckedIn: number;
    turnoutRate: number;
    totalCheckInScans: number;
    totalBooths: number;
    allocatedBooths: number;
    occupancyRate: number;
    totalB2BMeetings: number;
    completedB2BMeetings: number;
    feedbackSubmissions: number;
    satisfactionRating: string;
  };
}
