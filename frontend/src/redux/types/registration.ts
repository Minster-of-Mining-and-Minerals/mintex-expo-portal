export type FieldType =
  // Basic Input
  | "text"
  | "textarea"
  | "email"
  | "phone"
  | "number"
  | "password"
  | "url"
  | "searchable_text"
  // Selection
  | "select"
  | "multi_select"
  | "radio"
  | "checkboxes"
  | "boolean"
  | "country"
  | "region"
  // Date & Time
  | "date"
  | "time"
  | "datetime"
  | "date_range"
  // File & Media
  | "file"
  | "files"
  | "image"
  | "pdf"
  | "document"
  // Advanced
  | "address"
  | "full_name"
  | "currency"
  | "percentage"
  | "hidden"
  | "read_only"
  | "section_heading"
  | "description"
  | "divider"
  | "consent"
  // Event
  | "booth";

export type ConditionOperator =
  | "equals"
  | "not_equals"
  | "contains"
  | "is_empty"
  | "is_not_empty"
  | "in";

export interface ConditionRule {
  field: string;
  operator: ConditionOperator;
  value?: string | number | boolean | string[] | null;
}

export interface FieldConditions {
  rules: ConditionRule[];
  logic?: "AND" | "OR";
  action?: "SHOW" | "HIDE";
}

export interface FieldOption {
  label: string;
  value: string;
}

export interface FormField {
  key: string;
  label: string;
  type: FieldType;
  placeholder?: string;
  help_text?: string;
  default_value?: string | number | boolean | string[] | null;
  required?: boolean;
  disabled?: boolean;
  read_only?: boolean;
  min?: number;
  max?: number;
  min_length?: number;
  max_length?: number;
  pattern?: string;
  custom_error_message?: string;
  width?: "full" | "1/2" | "1/3" | "2/3";
  options?: FieldOption[];
  conditions?: FieldConditions;
  section_id?: string;
}

export interface FormSection {
  id: string;
  title: string;
  description?: string;
  fields: FormField[];
  conditions?: FieldConditions;
}

export interface FormSchemaDefinition {
  sections: FormSection[];
  fields?: FormField[];
}

export interface RegistrationFormVersion {
  id: string;
  form_id: string;
  version_number: number;
  schema_definition: FormSchemaDefinition;
  changelog?: string;
  is_active: boolean;
  published_at?: string;
  created_at: string;
  updated_at?: string;
}

export interface RegistrationForm {
  id: string;
  title: string;
  slug: string;
  description?: string;
  category: string;
  status: "DRAFT" | "ACTIVE" | "ARCHIVED";
  current_version_id?: string;
  currentVersion?: RegistrationFormVersion;
  versions?: RegistrationFormVersion[];
  field_count?: number;
  card_count?: number;
  submission_count?: number;
  cards?: RegistrationCard[];
  created_at: string;
  updated_at: string;
}

export interface RegistrationCardAvailability {
  status: "OPEN" | "COMING_SOON" | "CLOSED" | "FULL";
  label: string;
  is_open: boolean;
}

export interface RegistrationCard {
  id: string;
  title: string;
  slug: string;
  short_description?: string;
  detailed_description?: string;
  icon: string;
  image_url?: string;
  badge_text?: string;
  form_id?: string;
  assigned_form_version_id?: string;
  form?: RegistrationForm;
  assignedVersion?: RegistrationFormVersion;
  opening_date?: string;
  closing_date?: string;
  capacity?: number;
  display_order: number;
  status: "DRAFT" | "PUBLISHED" | "UNPUBLISHED" | "ARCHIVED";
  submission_count?: number;
  availability?: RegistrationCardAvailability;
  created_at?: string;
  updated_at?: string;
}

export interface RegistrationResponse {
  id: string;
  registration_id: string;
  field_key: string;
  field_label?: string;
  field_type: string;
  section_id?: string;
  response_value?: string | number | boolean | string[] | null | Record<string, unknown>;
  created_at: string;
}

export interface RegistrationFile {
  id: string;
  registration_id: string;
  field_key: string;
  original_filename: string;
  stored_filename: string;
  mime_type: string;
  file_size: number;
  storage_path: string;
  public_url: string;
  created_at: string;
}

export type FormFieldValue = string | number | boolean | string[] | null | undefined | Record<string, unknown>;

export interface UploadedFileMeta {
  original_filename: string;
  stored_filename: string;
  mime_type: string;
  file_size: number;
  storage_path: string;
  public_url: string;
  field_key?: string;
}

export interface RegistrationSubmission {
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
  card?: RegistrationCard;
  form?: RegistrationForm;
  formVersion?: RegistrationFormVersion;
  responses?: RegistrationResponse[];
  files?: RegistrationFile[];
  reviewer?: {
    user_id: string;
    full_name: string;
    email: string;
  };
  reviewed_at?: string;
  submitted_at: string;
  created_at: string;
  updated_at: string;
  /** Booth the exhibitor selected on the form */
  requested_slot_id?: string | null;
  requestedSlot?: {
    id: string;
    slot_code: string;
    slot_name: string;
    dimensions?: string;
    slot_type?: string;
    status: string;
    area?: { id: string; name: string };
  } | null;
}
