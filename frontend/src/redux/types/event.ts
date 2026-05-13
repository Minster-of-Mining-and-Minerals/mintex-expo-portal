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
    start_date: string;
    end_date: string;
    check_in_start?: string;
    check_in_end?: string;
    location?: string;
    status: "UPCOMING" | "ONGOING" | "COMPLETED" | "CANCELLED";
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
    user?: any; // Replace with proper user type
    schedule?: EventSchedule;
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
    title?: string;
    start_date: string;
    end_date: string;
    check_in_start?: string;
    check_in_end?: string;
    location?: string;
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
