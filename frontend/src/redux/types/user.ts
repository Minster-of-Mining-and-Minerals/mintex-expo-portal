export interface UserType {
  user_type_id: string;
  name: string;
  description?: string;
}

export interface UserPosition {
  user_position_id: string;
  name: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface Role {
  role_id: string;
  name: string;
  description?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PermissionGroup {
  permission_group_id: string;
  name: string;
  description?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserProfileImage {
  attachment_id: string;
  file_name: string;
  file_path: string;
}

export type UserGender = "MALE" | "FEMALE";

export interface User {
  user_id: string;
  full_name: string;
  gender: UserGender;
  email: string;
  phone_number?: string;
  is_active: boolean;
  is_first_logged_in: boolean;
  last_login_at?: string;
  password_changed_at?: string;
  /** Relative file path for display (from profile attachment) */
  profile_image?: string | null;
  profile_image_attachment_id?: string | null;
  profileImage?: UserProfileImage | null;
  created_at: string;
  updated_at: string;
  roles?: Role[];
  permissionGroups?: PermissionGroup[];
  structure_id?: string;
  structure?: {
    structure_id: string;
    name: string;
    parent_id?: string | null;
    level?: number;
  };
  department_id?: string | null;
  department?: {
    department_id: string;
    name: string;
    parent_id?: string | null;
    level?: number;
  };
  apk_role?: "admin" | "event_manager" | "agent" | null;
  mobileApkRole?: {
    code: string;
    display_name: string;
  } | null;
}

// Payloads
export interface CreateUserPayload {
  full_name: string;
  gender: UserGender;
  email: string;
  phone_number?: string;
  role_ids?: string[];
  structure_id?: string;
  department_id?: string | null;
}

export interface UpdateUserPayload {
  full_name?: string;
  gender?: UserGender;
  email?: string;
  phone_number?: string;
  role_ids?: string[];
  structure_id?: string;
  department_id?: string | null;
  is_active?: boolean;
  profile_image_attachment_id?: string | null;
}

export interface ToggleUserStatusPayload {
  is_active: boolean;
}
