export interface AppNotification {
  notification_id: string;
  recipient_id: string;
  recipient_type: string;
  title: string;
  message: string;
  related_entity_type: string | null;
  related_entity_id: string | null;
  is_read: boolean;
  created_at: string;
  updated_at?: string;
}

export interface NotificationListResponse {
  success: boolean;
  message: string;
  data: AppNotification[];
  meta?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface UnreadCountResponse {
  success: boolean;
  data: { count: number };
}
