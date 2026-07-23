export type PublicSessionDisplayStatus =
  | "upcoming"
  | "live"
  | "past"
  | "cancelled";

export type PublicSessionAttachment = {
  attachment_id: string;
  file_name: string;
  file_path: string;
  url: string;
};

export type PublicSessionClosureAttachments = {
  recording: PublicSessionAttachment | null;
  recordings?: PublicSessionAttachment[];
  photos: {
    structure_name: string;
    attachment: PublicSessionAttachment;
  }[];
  documents: PublicSessionAttachment[];
};

export type PublicEventSession = {
  schedule_id: string;
  title: string | null;
  topic: string | null;
  presenter: string;
  start_date: string;
  end_date: string;
  status: "UPCOMING" | "ONGOING" | "COMPLETED" | "CANCELLED";
  closure_status?: "NOT_APPLICABLE" | "PENDING_CLOSURE" | "CLOSED";
  closed_at?: string | null;
  display_status: PublicSessionDisplayStatus;
  is_closed: boolean;
  attachments: PublicSessionClosureAttachments | null;
};

export type PublicEventCatalogItem = {
  event_id: string;
  title: string;
  description: string | null;
  is_active: boolean;
  structure: {
    structure_id: string;
    name: string;
  } | null;
  schedules: PublicEventSession[];
  session_count: number;
};
