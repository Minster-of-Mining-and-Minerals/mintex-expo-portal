export type IssueStatus =
  | "OPEN"
  | "IN_PROGRESS"
  | "ASSIGNED"
  | "ESCALATED"
  | "RESOLVED"
  | "REOPENED"
  | "CLOSED"
  | "PENDING";

export type ReopenAfterUnit = "HOUR" | "DAY" | "WEEK";

export type EscalationMode =
  | "NORMAL_FLOW"
  | "DIRECT_TO_PARENT"
  | "DIRECT_TO_TOP_DEPARTMENT"
  | "DIRECT_TO_TOP_STRUCTURE"
  | "DIRECT_TO_SPECIFIC_DEPARTMENT"
  | "DIRECT_TO_SPECIFIC_STRUCTURE";

export interface IssueCategory {
  issue_category_id: string;
  name: string;
  code: string;
  description?: string | null;
  is_active: boolean;
  sort_order: number;
}

export interface IssuePriority {
  priority_id: string;
  name: string;
  code: string;
  color: string;
  description?: string | null;
  escalation_mode: EscalationMode;
  auto_escalate_enabled: boolean;
  target_structure_id?: string | null;
  target_department_id?: string | null;
  max_department_levels_to_skip: number;
  max_structure_levels_to_skip: number;
  sla_hours?: number | null;
  auto_escalate_after_hours?: number | null;
  require_approval_before_close: boolean;
  require_top_department_review: boolean;
  require_structure_admin_approval: boolean;
  reopen_after_value?: number | null;
  reopen_after_unit?: ReopenAfterUnit | null;
  is_active: boolean;
  sort_order: number;
}

export interface IssuePrioritySnapshot {
  priority_id?: string;
  code?: string;
  name?: string;
  escalation_mode?: EscalationMode;
  auto_escalate_enabled?: boolean;
  target_structure_id?: string | null;
  target_department_id?: string | null;
  max_department_levels_to_skip?: number;
  max_structure_levels_to_skip?: number;
  sla_hours?: number | null;
  auto_escalate_after_hours?: number | null;
  require_approval_before_close?: boolean;
  require_top_department_review?: boolean;
  require_structure_admin_approval?: boolean;
  reopen_after_value?: number | null;
  reopen_after_unit?: ReopenAfterUnit | null;
  captured_at?: string;
}

export interface IssueAttachmentRow {
  issue_attachment_id: string;
  attachment?: {
    attachment_id: string;
    file_name: string;
    file_path: string;
  };
}

export interface IssueEscalationAttachmentRow {
  escalation_attachment_id: string;
  attachment?: {
    attachment_id: string;
    file_name: string;
    file_path: string;
  };
}

export interface IssueEscalationRow {
  escalation_id: string;
  escalation_reason: string;
  note?: string | null;
  direction: "UP" | "DOWN" | "ASSIGN" | "AUTO";
  is_automatic: boolean;
  created_at: string;
  fromDepartment?: { department_id: string; name: string };
  toDepartment?: { department_id: string; name: string };
  escalatedBy?: { user_id: string; full_name: string };
  attachments?: IssueEscalationAttachmentRow[];
}

export interface IssueResolutionAttachmentRow {
  resolution_attachment_id: string;
  attachment?: {
    attachment_id: string;
    file_name: string;
    file_path: string;
  };
}

export interface IssueResolutionRow {
  resolution_id: string;
  action_taken: string;
  note?: string | null;
  resolved_at: string;
  resolvedBy?: { user_id: string; full_name: string };
  attachments?: IssueResolutionAttachmentRow[];
}

export interface IssueActivityLogRow {
  activity_id: string;
  action: string;
  note?: string | null;
  previous_status?: string | null;
  new_status?: string | null;
  is_automatic: boolean;
  created_at: string;
  actor?: { user_id: string; full_name: string };
  fromDepartment?: { name: string };
  toDepartment?: { name: string };
}

export interface GroupComplaintHandler {
  user_id: string;
  full_name: string;
  email: string;
  phone_number?: string | null;
  is_active: boolean;
  structure_id?: string | null;
  department_id?: string | null;
  sector?: { name: string } | null;
  department?: { name: string } | null;
  roles: string[];
}

export interface Issue {
  issue_id: string;
  ticket_number: string;
  is_group_complaint?: boolean;
  customer_full_name: string;
  customer_phone_number: string;
  issue_category_id: string;
  title: string;
  reason: string;
  description?: string | null;
  requested_action?: string | null;
  submitted_by_full_name?: string | null;
  submitted_by_sector_name?: string | null;
  submitted_by_department_name?: string | null;
  submitted_by_role_name?: string | null;
  submitted_at?: string | null;
  structure_id: string;
  department_id: string;
  raised_by_user_id: string;
  current_assigned_department_id: string;
  current_assigned_structure_id: string;
  priority_id?: string | null;
  status: IssueStatus;
  marked_by_user_id?: string | null;
  marked_at?: string | null;
  status_before_mark?: string | null;
  sla_due_at?: string | null;
  escalation_rule_snapshot?: IssuePrioritySnapshot | null;
  closed_at?: string | null;
  created_at: string;
  updated_at: string;
  priority?: IssuePriority;
  category?: IssueCategory;
  structure?: { structure_id: string; name: string };
  currentStructure?: { structure_id: string; name: string };
  originDepartment?: { department_id: string; name: string };
  currentDepartment?: { department_id: string; name: string };
  raisedBy?: { user_id: string; full_name: string; email: string };
  markedBy?: { user_id: string; full_name: string; email?: string };
  assigned_to_user_id?: string | null;
  assignedUsers?: {
    user_id: string;
    full_name: string;
    email?: string;
    department_id?: string;
  }[];
  assignedTo?: {
    user_id: string;
    full_name: string;
    email?: string;
  } | null;
  attachments?: IssueAttachmentRow[];
  escalations?: IssueEscalationRow[];
  resolutions?: IssueResolutionRow[];
  activityLogs?: IssueActivityLogRow[];
}

export interface CreateIssuePayload {
  customer_full_name: string;
  customer_phone_number: string;
  issue_category_id: string;
  reason: string;
  priority_id?: string;
  attachment_ids: string[];
}

export interface EscalationPreviewStep {
  to_structure_id: string;
  to_department_id?: string | null;
  cross_structure?: boolean;
  to_structure_name?: string | null;
  to_department_name?: string | null;
}

export interface EscalationPreviewData {
  snapshot?: Record<string, unknown> | null;
  path: EscalationPreviewStep[];
  start?: {
    structure_id: string;
    department_id: string;
    structure_name?: string;
    department_name?: string;
  };
}

export interface IssueStatusCount {
  status: IssueStatus;
  count: number;
}

export interface IssuePriorityCount {
  priority_id: string | null;
  name: string;
  color: string;
  code: string;
  count: number;
}

export interface IssueCategoryCount {
  issue_category_id: string | null;
  name: string;
  code: string;
  count: number;
}

export interface IssueSlaBreachedSummary {
  issue_id: string;
  ticket_number?: string;
  title: string;
  status: IssueStatus;
  sla_due_at: string | null;
  priority: {
    priority_id: string;
    name: string;
    color: string;
    code: string;
  } | null;
}

export type IssueAssignmentType = "department" | "user";

export interface IssueAssignmentDepartmentOption {
  department_id: string;
  name: string;
  parent_id: string | null;
  level: number;
  path: string;
  is_current_assignment: boolean;
}

export interface IssueAssignmentUserOption {
  user_id: string;
  full_name: string;
  email: string;
  job_title: string | null;
  department_id: string;
  department_name: string | null;
  open_task_count: number;
  is_assigned: boolean;
}

export interface IssueAssignmentUsersByDepartment {
  department_id: string;
  department_name: string;
  path: string;
  users: IssueAssignmentUserOption[];
}

export interface IssueAssignmentOptions {
  current: {
    department_id: string;
    department_name?: string;
    department_path?: string | null;
    can_remove_department: boolean;
    assigned_to_user_id: string | null;
    assigned_users: {
      user_id: string;
      full_name: string;
      email?: string;
    }[];
    assigned_to: { user_id: string; full_name: string; email?: string } | null;
  };
  departments: IssueAssignmentDepartmentOption[];
  users: IssueAssignmentUserOption[];
  users_by_department: IssueAssignmentUsersByDepartment[];
}

export interface IssueDashboardStats {
  total: number;
  open: number;
  escalated: number;
  resolved: number;
  pending_closure: number;
  closed: number;
  sla_breached: number;
  by_status: IssueStatusCount[];
  by_priority: IssuePriorityCount[];
  by_category: IssueCategoryCount[];
  sla_breached_recent: IssueSlaBreachedSummary[];
}

export type PublicTrackedComplaintStatus = "pending" | "in_progress" | "resolved";

export interface PublicTrackedAttachment {
  attachment_id: string;
  file_name: string;
  file_path: string;
  created_at?: string;
}

export interface PublicTrackedResolution {
  resolution_id: string;
  summary: string;
  note?: string | null;
  resolved_at: string;
  resolver?: { full_name: string } | null;
  attachments?: PublicTrackedAttachment[];
}

export interface PublicTrackedComplaint {
  issue_id: string;
  ticket_number: string;
  status: PublicTrackedComplaintStatus;
  workflow_status: IssueStatus;
  created_at: string;
  reason: string;
  customer_full_name: string;
  customer_phone_number: string;
  category?: { name: string } | null;
  assigned_sector?: { name: string } | null;
  assigned_department?: { name: string } | null;
  priority?: { name: string; color: string } | null;
  attachments?: PublicTrackedAttachment[];
  resolutions?: PublicTrackedResolution[];
}
