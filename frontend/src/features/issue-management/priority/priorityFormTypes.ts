import type { EscalationMode, IssuePriority, ReopenAfterUnit } from "@/redux/types/issue";
import type { CreatePriorityPayload } from "@/redux/api/issuePriorityApi";

export const ESCALATION_MODE_OPTIONS: {
  value: EscalationMode;
  label: string;
  description: string;
}[] = [
  {
    value: "NORMAL_FLOW",
    label: "Normal flow",
    description: "Escalate one department level at a time, then to parent structure.",
  },
  {
    value: "DIRECT_TO_PARENT",
    label: "Direct to parent",
    description: "Next escalation jumps to the immediate parent department.",
  },
  {
    value: "DIRECT_TO_TOP_DEPARTMENT",
    label: "Top department",
    description: "Skip intermediate departments; go to the root department in the structure.",
  },
  {
    value: "DIRECT_TO_TOP_STRUCTURE",
    label: "Top structure",
    description: "Escalate to the central/root structure's top department.",
  },
  {
    value: "DIRECT_TO_SPECIFIC_DEPARTMENT",
    label: "Specific department",
    description: "Route directly to a configured target department.",
  },
  {
    value: "DIRECT_TO_SPECIFIC_STRUCTURE",
    label: "Specific structure",
    description: "Route directly to a configured target structure's root department.",
  },
];

export const REOPEN_AFTER_UNIT_OPTIONS: { value: ReopenAfterUnit; label: string }[] = [
  { value: "HOUR", label: "Hours" },
  { value: "DAY", label: "Days" },
  { value: "WEEK", label: "Weeks" },
];

export const REOPEN_WINDOW_PRESETS: {
  label: string;
  value: string;
  reopen_after_value: number;
  reopen_after_unit: ReopenAfterUnit;
}[] = [
  { label: "1 Hour", value: "1_HOUR", reopen_after_value: 1, reopen_after_unit: "HOUR" },
  { label: "24 Hours", value: "24_HOUR", reopen_after_value: 24, reopen_after_unit: "HOUR" },
  { label: "3 Days", value: "3_DAY", reopen_after_value: 3, reopen_after_unit: "DAY" },
  { label: "1 Week", value: "1_WEEK", reopen_after_value: 1, reopen_after_unit: "WEEK" },
];

export type PriorityFormState = {
  name: string;
  code: string;
  color: string;
  description: string;
  escalation_mode: EscalationMode;
  auto_escalate_enabled: boolean;
  target_structure_id: string;
  target_department_id: string;
  max_department_levels_to_skip: string;
  max_structure_levels_to_skip: string;
  sla_hours: string;
  auto_escalate_after_hours: string;
  require_approval_before_close: boolean;
  require_top_department_review: boolean;
  require_structure_admin_approval: boolean;
  reopen_after_value: string;
  reopen_after_unit: ReopenAfterUnit | "";
  is_active: boolean;
};

export const defaultPriorityFormState = (): PriorityFormState => ({
  name: "",
  code: "",
  color: "#3b82f6",
  description: "",
  escalation_mode: "NORMAL_FLOW",
  auto_escalate_enabled: false,
  target_structure_id: "",
  target_department_id: "",
  max_department_levels_to_skip: "0",
  max_structure_levels_to_skip: "0",
  sla_hours: "",
  auto_escalate_after_hours: "",
  require_approval_before_close: false,
  require_top_department_review: false,
  require_structure_admin_approval: false,
  reopen_after_value: "",
  reopen_after_unit: "",
  is_active: true,
});

export function priorityToFormState(p: IssuePriority): PriorityFormState {
  return {
    name: p.name,
    code: p.code,
    color: p.color,
    description: p.description || "",
    escalation_mode: p.escalation_mode,
    auto_escalate_enabled: p.auto_escalate_enabled,
    target_structure_id: p.target_structure_id || "",
    target_department_id: p.target_department_id || "",
    max_department_levels_to_skip: String(p.max_department_levels_to_skip ?? 0),
    max_structure_levels_to_skip: String(p.max_structure_levels_to_skip ?? 0),
    sla_hours: p.sla_hours != null ? String(p.sla_hours) : "",
    auto_escalate_after_hours:
      p.auto_escalate_after_hours != null ? String(p.auto_escalate_after_hours) : "",
    require_approval_before_close: p.require_approval_before_close,
    require_top_department_review: p.require_top_department_review,
    require_structure_admin_approval: p.require_structure_admin_approval,
    reopen_after_value:
      p.reopen_after_value != null ? String(p.reopen_after_value) : "",
    reopen_after_unit: p.reopen_after_unit || "",
    is_active: p.is_active,
  };
}

export function formStateToPayload(form: PriorityFormState): CreatePriorityPayload {
  return {
    name: form.name.trim(),
    code: form.code.trim().toUpperCase(),
    color: form.color,
    description: form.description.trim() || undefined,
    escalation_mode: form.escalation_mode,
    auto_escalate_enabled: form.auto_escalate_enabled,
    target_structure_id: form.target_structure_id || null,
    target_department_id: form.target_department_id || null,
    max_department_levels_to_skip: Number(form.max_department_levels_to_skip) || 0,
    max_structure_levels_to_skip: Number(form.max_structure_levels_to_skip) || 0,
    sla_hours: form.sla_hours ? Number(form.sla_hours) : null,
    auto_escalate_after_hours: form.auto_escalate_after_hours
      ? Number(form.auto_escalate_after_hours)
      : null,
    require_approval_before_close: form.require_approval_before_close,
    require_top_department_review: form.require_top_department_review,
    require_structure_admin_approval: form.require_structure_admin_approval,
    reopen_after_value: form.reopen_after_value
      ? Number(form.reopen_after_value)
      : null,
    reopen_after_unit: form.reopen_after_unit || null,
    is_active: form.is_active,
  };
}

export function formStateToPreviewConfig(form: PriorityFormState) {
  return {
    name: form.name,
    code: form.code,
    escalation_mode: form.escalation_mode,
    auto_escalate_enabled: form.auto_escalate_enabled,
    target_structure_id: form.target_structure_id || null,
    target_department_id: form.target_department_id || null,
    max_department_levels_to_skip: Number(form.max_department_levels_to_skip) || 0,
    max_structure_levels_to_skip: Number(form.max_structure_levels_to_skip) || 0,
    sla_hours: form.sla_hours ? Number(form.sla_hours) : null,
    auto_escalate_after_hours: form.auto_escalate_after_hours
      ? Number(form.auto_escalate_after_hours)
      : null,
    require_approval_before_close: form.require_approval_before_close,
    require_top_department_review: form.require_top_department_review,
    require_structure_admin_approval: form.require_structure_admin_approval,
    reopen_after_value: form.reopen_after_value
      ? Number(form.reopen_after_value)
      : null,
    reopen_after_unit: form.reopen_after_unit || null,
  };
}
