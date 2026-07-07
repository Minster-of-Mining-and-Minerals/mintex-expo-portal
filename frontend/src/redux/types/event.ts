export type SessionClosureStatus =
    | "NOT_APPLICABLE"
    | "PENDING_CLOSURE"
    | "CLOSED";

export interface SessionClosureStructureRequirement {
    structure_id: string;
    name: string;
    parent_id?: string | null;
    has_photos: boolean;
    photo_count: number;
}

export interface SessionClosureMediaItem {
    event_closure_media_id: string;
    schedule_id: string;
    structure_id?: string | null;
    media_type: "RECORDING" | "SESSION_PHOTO" | "REFERENCE_DOCUMENT";
    attachment_id: string;
    uploaded_by: string;
    created_at: string;
    attachment?: {
        attachment_id: string;
        file_name: string;
        file_path: string;
    };
    structure?: {
        structure_id: string;
        name: string;
    };
    uploader?: {
        user_id: string;
        full_name: string;
    };
}

export interface SessionClosureData {
    schedule: {
        schedule_id: string;
        event_id: string;
        title?: string | null;
        status: string;
        closure_status: SessionClosureStatus;
        closed_at?: string | null;
        closed_by?: string | null;
        recording_attachment_id?: string | null;
        start_date: string;
        end_date: string;
        recordingAttachment?: {
            attachment_id: string;
            file_name: string;
            file_path: string;
        } | null;
        event?: {
            event_id: string;
            title: string;
            structure_id: string;
            created_by: string;
            creator?: {
                user_id: string;
                full_name: string;
                email: string;
            };
            structure?: {
                structure_id: string;
                name: string;
            };
        };
    };
    required_structures: SessionClosureStructureRequirement[];
    media: SessionClosureMediaItem[];
    can_finalize: boolean;
    validation_errors: string[];
    is_ready_for_closure: boolean;
}

export interface Event {
    event_id: string;
    structure_id: string;
    title: string;
    description?: string;
    is_active: boolean;
    created_by: string;
    created_at: string;
    updated_at: string;
    creator?: {
        user_id: string;
        full_name: string;
        email: string;
    };
    structure?: {
        structure_id: string;
        name: string;
    };
    schedules?: EventSchedule[];
}

export interface EventSchedule {
    schedule_id: string;
    event_id: string;
    title?: string;
    topic: string;
    presenter: string;
    start_date: string;
    end_date: string;
    check_in_start?: string;
    check_in_end?: string;
    session_link?: string;
    status: "UPCOMING" | "ONGOING" | "COMPLETED" | "CANCELLED";
    closure_status?: SessionClosureStatus;
    publication_status?: "DRAFT" | "PUBLISHED";
    published_at?: string | null;
    published_by?: string | null;
    closed_at?: string | null;
    closed_by?: string | null;
    recording_attachment_id?: string | null;
    allow_late_check_in: boolean;
    late_after_minutes: number;
    created_at: string;
    updated_at: string;
    event?: Event;
    attendees?: any[]; // Replace with proper user type if needed
}

export interface EventParticipant {
    participant_id: string;
    user_id: string;
    schedule_id: string;
    attendance_code: string;
    qr_token: string;
    invitation_status: "PENDING" | "SENT" | "CONFIRMED" | "CANCELLED";
    attendance_status: "PRESENT" | "ABSENT" | "LATE";
    is_checked_in: boolean;
    checked_in_at?: string;
    check_in_method?: "QR" | "MANUAL";
    created_at: string;
    updated_at: string;
    can_view_session_link?: boolean;
    user?: {
        user_id: string;
        full_name: string;
        email: string;
        phone_number?: string;
        profile_image?: string;
        structure_id?: string;
        structure?: {
            structure_id: string;
            name: string;
            parent_id?: string | null;
            level?: number;
        };
    };
    schedule?: EventSchedule;
    is_absence_permitted?: boolean;
    absence_permission?: {
        category_id: string;
        description: string;
        granted_by: string;
        granted_at: string;
        category?: AttendancePermissionCategory | null;
        granter?: {
            user_id: string;
            full_name: string;
            email?: string;
        } | null;
    } | null;
}

export interface CheckInLog {
    log_id: string;
    participant_id: string;
    scanned_by?: string;
    scan_type: "QR" | "MANUAL";
    scan_result: "SUCCESS" | "FAILED" | "INVALID" | "ALREADY_USED";
    scanned_at: string;
    device_info?: string;
    ip_address?: string;
    participant?: EventParticipant;
    agent?: any; // User who scanned
}

export interface CreateEventPayload {
    title: string;
    description?: string;
    structure_id: string;
}

export interface UpdateEventPayload {
    title?: string;
    description?: string;
    is_active?: boolean;
}

export interface CreateSchedulePayload {
    event_id: string;
    topic: string;
    presenter: string;
    title?: string;
    start_date: string;
    end_date: string;
    check_in_start?: string;
    check_in_end?: string;
    session_link?: string;
    allow_late_check_in?: boolean;
    late_after_minutes?: number;
}

export interface UpdateSchedulePayload extends Partial<CreateSchedulePayload> {
    status?: "UPCOMING" | "ONGOING" | "COMPLETED" | "CANCELLED";
}

export interface RegisterParticipantsPayload {
    schedule_id: string;
    user_ids: string[];
}

export interface CheckInPayload {
    qr_token?: string;
    attendance_code?: string;
    device_info?: string;
    ip_address?: string;
}

export interface AttendancePermissionCategory {
    category_id: string;
    name: string;
    description?: string | null;
    sort_order: number;
    is_active?: boolean;
}

