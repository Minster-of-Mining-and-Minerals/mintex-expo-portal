"use client";

import React, { useState, useMemo } from "react";
import {
  FormField,
  FormSection,
  FormSchemaDefinition,
  ConditionRule,
  FieldConditions,
  FormFieldValue,
  UploadedFileMeta,
} from "@/redux/types/registration";
import {
  useUploadPublicRegistrationFileMutation,
  useSubmitPublicRegistrationMutation,
} from "@/redux/api/registrationApi";
import {
  CheckCircle2,
  Upload,
  FileText,
  AlertCircle,
  Copy,
  Check,
  Printer,
  ChevronRight,
  Loader2,
  X,
  Plus,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "react-toastify";
import { BoothPickerField } from "./BoothPickerField";

export interface SubmissionSuccessData {
  id: string;
  reference_number: string;
  status: string;
  submitted_at: string;
  applicant_name: string;
  applicant_email: string;
  card_title: string;
  sponsorship_level?: {
    id: string;
    name: string;
    amount: number;
    currency: string;
    payment_terms?: string;
  } | null;
  required_amount?: number | null;
  currency?: string | null;
  payment_status?: string;
  booth?: { id: string; code: string; label: string; status: string } | null;
}

interface DynamicFormRendererProps {
  schema: FormSchemaDefinition;
  cardId?: string;
  cardTitle?: string;
  previewMode?: boolean;
  sponsorshipLevelId?: string;
  /** Booth code chosen on the Booths page (?booth=A-07); fills the form's booth field */
  boothPreset?: string;
  onSuccess?: (data: SubmissionSuccessData) => void;
  /**
   * "plain" (default): just the form, used by the form builder preview.
   * "page": public /register layout: form card with a section rail beside it.
   */
  variant?: "plain" | "page";
  /** page variant: shown at the top of the form card (title, availability, package) */
  header?: React.ReactNode;
  /** page variant: extra blocks under the section rail (e.g. help contacts) */
  aside?: React.ReactNode;
}

const FILE_TYPES = ["file", "files", "image", "pdf", "document"];
const NON_INPUT_TYPES = ["section_heading", "description", "divider"];

/** Shared look for text-like inputs. */
const inputClass = (error?: string, extra?: string) =>
  cn(
    "w-full rounded-[10px] border bg-white px-3.5 text-[15px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-4 disabled:cursor-not-allowed disabled:bg-slate-100",
    error
      ? "border-2 border-red-600 bg-red-50 focus:ring-red-100"
      : "border-slate-300 focus:border-[#073A55] focus:ring-[#E8C468]/40",
    extra ?? "h-12"
  );

const prettyStatus = (s?: string) =>
  (s || "SUBMITTED")
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/^./, (c) => c.toUpperCase());

export function evaluateCondition(
  cond: ConditionRule,
  values: Record<string, FormFieldValue>
): boolean {
  if (!cond || !cond.field) return true;
  const fieldValue = values[cond.field];
  const targetValue = cond.value;

  switch (cond.operator) {
    case "equals":
      return String(fieldValue ?? "").trim().toLowerCase() === String(targetValue ?? "").trim().toLowerCase();
    case "not_equals":
      return String(fieldValue ?? "").trim().toLowerCase() !== String(targetValue ?? "").trim().toLowerCase();
    case "contains":
      if (Array.isArray(fieldValue)) {
        return fieldValue.some((v) => String(v).toLowerCase().includes(String(targetValue).toLowerCase()));
      }
      return String(fieldValue ?? "").toLowerCase().includes(String(targetValue ?? "").toLowerCase());
    case "is_empty":
      return fieldValue === undefined || fieldValue === null || fieldValue === "" || (Array.isArray(fieldValue) && fieldValue.length === 0);
    case "is_not_empty":
      return fieldValue !== undefined && fieldValue !== null && fieldValue !== "" && (!Array.isArray(fieldValue) || fieldValue.length > 0);
    case "in":
      if (Array.isArray(targetValue)) {
        return targetValue.map(String).includes(String(fieldValue));
      }
      return false;
    default:
      return true;
  }
}

export function isFieldVisible(
  field: FormField,
  values: Record<string, FormFieldValue>,
  sectionConditions?: FieldConditions
): boolean {
  // Check section conditions
  if (sectionConditions && Array.isArray(sectionConditions.rules) && sectionConditions.rules.length > 0) {
    const { rules, logic = "AND", action = "SHOW" } = sectionConditions;
    const matches = rules.map((r: ConditionRule) => evaluateCondition(r, values));
    const matched = logic === "OR" ? matches.some(Boolean) : matches.every(Boolean);
    const visible = action === "HIDE" ? !matched : matched;
    if (!visible) return false;
  }

  // Check field conditions
  if (!field.conditions || !Array.isArray(field.conditions.rules) || field.conditions.rules.length === 0) {
    return true;
  }

  const { rules, logic = "AND", action = "SHOW" } = field.conditions;
  const matches = rules.map((r) => evaluateCondition(r, values));
  const matched = logic === "OR" ? matches.some(Boolean) : matches.every(Boolean);

  if (action === "HIDE") {
    return !matched;
  }
  return matched;
}

export function DynamicFormRenderer({
  schema,
  cardId,
  cardTitle,
  previewMode = false,
  sponsorshipLevelId,
  boothPreset,
  onSuccess,
  variant = "plain",
  header,
  aside,
}: DynamicFormRendererProps) {
  // Initialize default form values
  const initialValues = useMemo(() => {
    const vals: Record<string, FormFieldValue> = {};
    const processField = (f: FormField) => {
      if (f.type === "booth" && boothPreset) {
        vals[f.key] = boothPreset;
      } else if (f.default_value !== undefined) {
        vals[f.key] = f.default_value;
      } else if (f.type === "checkboxes" || f.type === "multi_select") {
        vals[f.key] = [];
      } else if (f.type === "boolean" || f.type === "consent") {
        vals[f.key] = false;
      } else {
        vals[f.key] = "";
      }
    };

    if (Array.isArray(schema.sections)) {
      schema.sections.forEach((s) => s.fields?.forEach(processField));
    }
    if (Array.isArray(schema.fields)) {
      schema.fields.forEach(processField);
    }
    return vals;
  }, [schema, boothPreset]);

  const [formValues, setFormValues] = useState<Record<string, FormFieldValue>>(initialValues);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [uploadedFiles, setUploadedFiles] = useState<Record<string, UploadedFileMeta[]>>({});
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [submissionSuccess, setSubmissionSuccess] = useState<SubmissionSuccessData | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  const [uploadFile] = useUploadPublicRegistrationFileMutation();
  const [submitRegistration, { isLoading: isSubmitting }] = useSubmitPublicRegistrationMutation();

  const handleValueChange = (key: string, value: FormFieldValue) => {
    setFormValues((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleFileUpload = async (fieldKey: string, files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingField(fieldKey);

    try {
      const file = files[0];
      const formData = new FormData();
      formData.append("file", file);
      formData.append("field_key", fieldKey);

      const result = await uploadFile(formData).unwrap();
      setUploadedFiles((prev) => ({
        ...prev,
        [fieldKey]: [...(prev[fieldKey] || []), result],
      }));
      handleValueChange(fieldKey, result.public_url);
      toast.success(`Uploaded "${file.name}" successfully`);
    } catch (err: unknown) {
      console.error("Upload error:", err);
      const msg = (err as { data?: { message?: string }; message?: string })?.data?.message || (err as { message?: string })?.message || "File upload failed";
      toast.error(msg);
    } finally {
      setUploadingField(null);
    }
  };

  const handleRemoveFile = (fieldKey: string, index: number) => {
    setUploadedFiles((prev) => {
      const updated = [...(prev[fieldKey] || [])];
      updated.splice(index, 1);
      if (updated.length === 0) {
        handleValueChange(fieldKey, "");
      }
      return { ...prev, [fieldKey]: updated };
    });
  };

  // Validate form before submission
  const validateForm = () => {
    const errors: Record<string, string> = {};

    const checkField = (f: FormField, sectionConditions?: FieldConditions) => {
      // Don't validate non-input fields
      if (["section_heading", "description", "divider"].includes(f.type)) return;

      const visible = isFieldVisible(f, formValues, sectionConditions);
      if (!visible) return;

      const val = formValues[f.key];
      const isFile = ["file", "files", "image", "pdf", "document"].includes(f.type);

      if (isFile) {
        const hasFiles = (uploadedFiles[f.key] && uploadedFiles[f.key].length > 0) || val;
        if (f.required && !hasFiles) {
          errors[f.key] = f.custom_error_message || `${f.label} is required. Please upload a file.`;
        }
        return;
      }

      const isEmpty =
        val === undefined ||
        val === null ||
        (typeof val === "string" && val.trim() === "") ||
        (Array.isArray(val) && val.length === 0);

      if (f.required && isEmpty) {
        errors[f.key] = f.custom_error_message || `${f.label} is required.`;
        return;
      }

      if (isEmpty) return;

      if (f.type === "email") {
        const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!regex.test(String(val).trim())) {
          errors[f.key] = "Please enter a valid email address.";
        }
      }

      if (f.type === "consent" && f.required && !val) {
        errors[f.key] = "You must agree to the terms to proceed.";
      }
    };

    if (Array.isArray(schema.sections)) {
      schema.sections.forEach((s) => {
        s.fields?.forEach((f) => checkField(f, s.conditions));
      });
    }
    if (Array.isArray(schema.fields)) {
      schema.fields.forEach((f) => checkField(f));
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error("Please fill in all required fields accurately.");
      const firstErrorKey = Object.keys(fieldErrors)[0];
      if (firstErrorKey) {
        const el = document.getElementById(`field-${firstErrorKey}`);
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }

    if (previewMode) {
      toast.info("Form validation passed! (Preview Mode: No data submitted to backend)");
      return;
    }

    if (!cardId) {
      toast.error("Unable to submit: Registration card ID is missing.");
      return;
    }

    // Collect all uploaded file objects
    const allFiles: UploadedFileMeta[] = [];
    Object.values(uploadedFiles).forEach((files) => {
      files.forEach((f) => allFiles.push(f));
    });

    try {
      const result = await submitRegistration({
        card_id: cardId,
        sponsorship_level_id: sponsorshipLevelId || undefined,
        values: formValues,
        files: allFiles,
      }).unwrap();

      setSubmissionSuccess(result);
      // Bring the confirmation into view (the submit button is at the bottom of a long form)
      requestAnimationFrame(() =>
        document.getElementById("registration-success")?.scrollIntoView({ behavior: "smooth", block: "start" })
      );
      if (onSuccess) {
        onSuccess(result);
      }
      toast.success("Registration submitted successfully!");
    } catch (err: unknown) {
      console.error("Submission error:", err);
      const errorObj = err as { data?: { message?: string; errors?: Record<string, string> }; message?: string };
      if (errorObj?.data?.errors) {
        setFieldErrors(errorObj.data.errors);
      }
      toast.error(errorObj?.data?.message || errorObj?.message || "Registration failed. Please check form inputs.");
    }
  };

  const handleCopyRef = () => {
    if (submissionSuccess?.reference_number) {
      navigator.clipboard.writeText(submissionSuccess.reference_number);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 2000);
      toast.success("Reference number copied to clipboard!");
    }
  };

  // ─── Section progress (for the "page" rail) ──────────────────────────
  const sectionList: FormSection[] = Array.isArray(schema.sections) ? schema.sections : [];
  const isSectionVisible = (section: FormSection) =>
    !section.conditions ||
    isFieldVisible({ key: section.id, label: section.title, type: "text", conditions: section.conditions }, formValues);

  const isFilled = (f: FormField) => {
    if (FILE_TYPES.includes(f.type)) return (uploadedFiles[f.key]?.length ?? 0) > 0 || Boolean(formValues[f.key]);
    const v = formValues[f.key];
    if (f.type === "consent" || f.type === "boolean") return v === true;
    if (Array.isArray(v)) return v.length > 0;
    return v !== undefined && v !== null && String(v).trim() !== "";
  };

  const visibleSections = sectionList
    .map((section, index) => ({ section, index }))
    .filter(({ section }) => isSectionVisible(section));

  const sectionDone = (section: FormSection) => {
    const inputs = (section.fields || []).filter(
      (f) => !NON_INPUT_TYPES.includes(f.type) && isFieldVisible(f, formValues, section.conditions)
    );
    const required = inputs.filter((f) => f.required);
    if (required.length > 0) return required.every(isFilled);
    return inputs.some(isFilled);
  };
  const doneFlags = visibleSections.map(({ section }) => sectionDone(section));
  const currentIdx = doneFlags.findIndex((d) => !d);
  const progressPct = visibleSections.length
    ? Math.round((doneFlags.filter(Boolean).length / visibleSections.length) * 100)
    : 0;
  const showRail = variant === "page" && visibleSections.length > 1;

  // ─── Render: Success Confirmation Screen ──────────────────────────────
  if (submissionSuccess) {
    return (
      <div
        id="registration-success"
        aria-live="polite"
        className="scroll-mt-32 overflow-hidden rounded-[20px] border border-slate-200 bg-white shadow-[0_10px_28px_rgba(3,30,45,0.06)] animate-in fade-in zoom-in-95 duration-300"
      >
        <div className="flex flex-wrap items-center gap-6 bg-[#052B40] px-6 py-8 text-white sm:px-10">
          <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-[#E8C468] text-[#052B40]">
            <CheckCircle2 className="size-9" aria-hidden="true" />
          </span>
          <div className="min-w-[240px] flex-1">
            <h2 className="text-2xl font-extrabold sm:text-3xl">Registration received</h2>
            <p className="mt-1.5 text-[15px] leading-relaxed text-white/80">
              Thank you, <span className="font-semibold text-white">{submissionSuccess.applicant_name}</span>. Your
              registration for{" "}
              <span className="font-semibold text-white">{cardTitle || submissionSuccess.card_title}</span> is with the
              MINTEX Expo organizing committee.
            </p>
          </div>
          <div className="rounded-2xl border border-white/20 bg-white/10 px-5 py-3">
            <div className="text-xs font-semibold uppercase tracking-[0.06em] text-white/70">Reference number</div>
            <div className="select-all font-mono text-xl font-bold text-[#E8C468] sm:text-2xl">
              {submissionSuccess.reference_number}
            </div>
            <button
              type="button"
              onClick={handleCopyRef}
              className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-white/85 underline-offset-2 hover:text-white hover:underline"
            >
              {copiedRef ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              {copiedRef ? "Copied" : "Copy reference"}
            </button>
          </div>
        </div>

        <div className="grid gap-8 p-6 sm:p-10 md:grid-cols-2">
          <div>
            <h3 className="mb-3 text-lg font-extrabold text-[#052B40]">Your registration</h3>
            <dl className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 text-sm">
              <div className="flex justify-between gap-4 px-4 py-3">
                <dt className="text-slate-500">Applicant</dt>
                <dd className="text-right font-semibold text-slate-800">{submissionSuccess.applicant_name}</dd>
              </div>
              {submissionSuccess.applicant_email && (
                <div className="flex justify-between gap-4 px-4 py-3">
                  <dt className="text-slate-500">Email</dt>
                  <dd className="break-all text-right font-semibold text-slate-800">{submissionSuccess.applicant_email}</dd>
                </div>
              )}
              <div className="flex items-center justify-between gap-4 px-4 py-3">
                <dt className="text-slate-500">Status</dt>
                <dd>
                  <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                    {prettyStatus(submissionSuccess.status)}
                  </span>
                </dd>
              </div>
              <div className="flex justify-between gap-4 px-4 py-3">
                <dt className="text-slate-500">Submitted</dt>
                <dd className="text-right font-medium text-slate-700">
                  {new Date(submissionSuccess.submitted_at || Date.now()).toLocaleString()}
                </dd>
              </div>
            </dl>
          </div>

          <div className="flex flex-col gap-4">
            {submissionSuccess.booth && (
              <div className="flex items-center gap-4 rounded-2xl border-2 border-amber-600 bg-amber-50 p-4 sm:p-5">
                <span className="font-mono text-2xl font-bold text-[#052B40]">{submissionSuccess.booth.code}</span>
                <span className="flex flex-col gap-0.5">
                  <span className="font-bold text-amber-900">Your booth is held</span>
                  <span className="text-sm text-slate-700">
                    Booth {submissionSuccess.booth.label}. It is confirmed when your registration is approved.
                  </span>
                </span>
              </div>
            )}

            {submissionSuccess.sponsorship_level && (
              <div className="rounded-2xl border-2 border-[#E8C468] bg-[#FBF5E3] p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-[0.06em] text-[#8B6A0E]">Sponsorship package</span>
                  <span className="rounded-full border border-amber-300 bg-white px-2.5 py-0.5 text-xs font-bold text-amber-900">
                    Payment: {prettyStatus(submissionSuccess.payment_status || "NOT_PAID")}
                  </span>
                </div>
                <div className="mt-2 text-lg font-extrabold text-[#052B40]">
                  {submissionSuccess.sponsorship_level.name} ·{" "}
                  <span className="tabular-nums">
                    {submissionSuccess.sponsorship_level.currency}{" "}
                    {Number(submissionSuccess.sponsorship_level.amount).toLocaleString()}
                  </span>
                </div>
                {submissionSuccess.sponsorship_level.payment_terms && (
                  <p className="mt-2 text-sm leading-relaxed text-slate-700">
                    <span className="font-semibold">Payment terms: </span>
                    {submissionSuccess.sponsorship_level.payment_terms}
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#E8C468] px-6 font-extrabold text-[#052B40] transition hover:bg-[#dfb64f] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50"
              >
                <Printer className="size-4" aria-hidden="true" />
                Print confirmation
              </button>
              <button
                type="button"
                onClick={() => {
                  setSubmissionSuccess(null);
                  setFormValues(initialValues);
                  setUploadedFiles({});
                }}
                className="inline-flex min-h-12 items-center justify-center rounded-full border-[1.5px] border-[#073A55] bg-white px-6 font-bold text-[#073A55] transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50"
              >
                Submit another registration
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ─── Render: Single Field Component ──────────────────────────────────
  const renderField = (field: FormField, sectionConditions?: FieldConditions) => {
    const visible = isFieldVisible(field, formValues, sectionConditions);
    if (!visible) return null;

    const value = formValues[field.key] ?? "";
    const error = fieldErrors[field.key];
    const widthClass =
      field.width === "1/2"
        ? "col-span-12 md:col-span-6"
        : field.width === "1/3"
        ? "col-span-12 md:col-span-4"
        : field.width === "2/3"
        ? "col-span-12 md:col-span-8"
        : "col-span-12";

    // Non-input fields
    if (field.type === "section_heading") {
      return (
        <div key={field.key} className="col-span-12 border-b border-slate-200 pb-2 pt-3">
          <h4 className="text-base font-extrabold text-[#052B40]">{field.label}</h4>
          {field.help_text && <p className="mt-1 text-[13px] text-slate-500">{field.help_text}</p>}
        </div>
      );
    }

    if (field.type === "description") {
      return (
        <div key={field.key} className="col-span-12 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-600">
          {field.label}
        </div>
      );
    }

    if (field.type === "divider") {
      return (
        <div key={field.key} className="col-span-12 py-1">
          <hr className="border-slate-200" />
        </div>
      );
    }

    const pillClass = (on: boolean) =>
      cn(
        "relative inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition focus-within:ring-4 focus-within:ring-[#E8C468]/50",
        on
          ? "border-[#073A55] bg-[#073A55] text-white"
          : "border-slate-300 bg-white text-slate-700 hover:border-[#073A55]"
      );

    return (
      <div key={field.key} id={`field-${field.key}`} className={`${widthClass} min-w-0 space-y-1.5`}>
        {/* Label */}
        {field.type !== "consent" && (
          <label className="block text-sm font-semibold text-slate-700">
            {field.label}
            {field.required && <span className="ml-1 text-red-700">*</span>}
          </label>
        )}

        {/* Input by Field Type */}
        {(() => {
          switch (field.type) {
            case "textarea":
              return (
                <textarea
                  rows={4}
                  value={String(value)}
                  placeholder={field.placeholder || ""}
                  disabled={field.disabled}
                  readOnly={field.read_only}
                  onChange={(e) => handleValueChange(field.key, e.target.value)}
                  className={inputClass(error, "min-h-28 py-3 leading-relaxed")}
                />
              );

            case "booth":
              return (
                <BoothPickerField
                  fieldKey={field.key}
                  value={String(value ?? "")}
                  onChange={(code) => handleValueChange(field.key, code)}
                  error={error}
                  disabled={field.disabled || previewMode}
                />
              );

            case "select":
            case "country":
              return (
                <select
                  value={String(value)}
                  disabled={field.disabled}
                  onChange={(e) => handleValueChange(field.key, e.target.value)}
                  className={inputClass(error, "h-12 cursor-pointer")}
                >
                  <option value="">{field.placeholder || "Select an option..."}</option>
                  {field.options?.map((opt, idx) => (
                    <option key={idx} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              );

            case "radio":
              return (
                <div className="flex flex-wrap gap-2 pt-1">
                  {field.options?.map((opt, idx) => {
                    const isChecked = String(value) === String(opt.value);
                    return (
                      <label key={idx} className={pillClass(isChecked)}>
                        <input
                          type="radio"
                          name={field.key}
                          value={opt.value}
                          checked={isChecked}
                          onChange={() => handleValueChange(field.key, opt.value)}
                          className="sr-only"
                        />
                        <span
                          aria-hidden="true"
                          className={cn(
                            "size-4 shrink-0 rounded-full border-2",
                            isChecked ? "border-[5px] border-[#E8C468] bg-white" : "border-slate-400"
                          )}
                        />
                        {opt.label}
                      </label>
                    );
                  })}
                </div>
              );

            case "checkboxes":
            case "multi_select": {
              const selectedArr: string[] = Array.isArray(value) ? value : [];
              return (
                <div className="flex flex-wrap gap-2 pt-1">
                  {field.options?.map((opt, idx) => {
                    const isChecked = selectedArr.includes(opt.value);
                    return (
                      <label key={idx} className={pillClass(isChecked)}>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              handleValueChange(field.key, [...selectedArr, opt.value]);
                            } else {
                              handleValueChange(
                                field.key,
                                selectedArr.filter((v) => v !== opt.value)
                              );
                            }
                          }}
                          className="sr-only"
                        />
                        {isChecked ? (
                          <Check className="size-4 shrink-0" aria-hidden="true" />
                        ) : (
                          <Plus className="size-4 shrink-0 text-slate-400" aria-hidden="true" />
                        )}
                        {opt.label}
                      </label>
                    );
                  })}
                </div>
              );
            }

            case "boolean":
              return (
                <div className="flex items-center gap-3 pt-1">
                  <label className="relative inline-flex cursor-pointer items-center">
                    <input
                      type="checkbox"
                      checked={Boolean(value)}
                      onChange={(e) => handleValueChange(field.key, e.target.checked)}
                      className="peer sr-only"
                    />
                    <div className="h-7 w-12 rounded-full bg-slate-300 transition after:absolute after:left-[3px] after:top-[3px] after:size-[22px] after:rounded-full after:bg-white after:shadow after:transition-all after:content-[''] peer-checked:bg-[#073A55] peer-checked:after:translate-x-5 peer-focus-visible:ring-4 peer-focus-visible:ring-[#E8C468]/50" />
                    <span className="ml-3 text-sm font-semibold text-slate-700">{value ? "Yes" : "No"}</span>
                  </label>
                </div>
              );

            case "consent":
              return (
                <label
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition",
                    error ? "border-2 border-red-600 bg-red-50" : "border-slate-200 bg-slate-50 hover:border-slate-300"
                  )}
                >
                  <input
                    type="checkbox"
                    checked={Boolean(value)}
                    onChange={(e) => handleValueChange(field.key, e.target.checked)}
                    className="mt-0.5 size-5 shrink-0 cursor-pointer accent-[#073A55]"
                  />
                  <span className="text-sm leading-relaxed text-slate-700">
                    {field.label}
                    {field.required && <span className="ml-1 text-red-700">*</span>}
                  </span>
                </label>
              );

            case "file":
            case "files":
            case "document":
            case "pdf":
            case "image": {
              const currentFiles = uploadedFiles[field.key] || [];
              const isUploading = uploadingField === field.key;
              return (
                <div className="space-y-2.5">
                  <div
                    className={cn(
                      "relative flex cursor-pointer items-center gap-4 rounded-2xl border-2 border-dashed px-5 py-4 transition focus-within:ring-4 focus-within:ring-[#E8C468]/50",
                      error ? "border-red-500 bg-red-50" : "border-slate-400 bg-slate-50 hover:border-[#073A55] hover:bg-slate-100/60"
                    )}
                  >
                    <input
                      type="file"
                      disabled={isUploading}
                      onChange={(e) => handleFileUpload(field.key, e.target.files)}
                      aria-label={`Upload ${field.label}`}
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    />
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#E7EEF3] text-[#073A55]">
                      {isUploading ? (
                        <Loader2 className="size-5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Upload className="size-5" aria-hidden="true" />
                      )}
                    </span>
                    <span className="flex flex-col gap-0.5">
                      <span className="text-[15px] font-bold text-[#052B40]">
                        {isUploading ? "Uploading…" : "Choose a file or drag it here"}
                      </span>
                      <span className="text-[13px] text-slate-500">PDF, Word, Excel or images · up to 25 MB</span>
                    </span>
                  </div>

                  {/* Uploaded File List */}
                  {currentFiles.length > 0 && (
                    <div className="space-y-2">
                      {currentFiles.map((fileObj, fIdx) => (
                        <div
                          key={fIdx}
                          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <FileText className="size-4 shrink-0 text-emerald-700" aria-hidden="true" />
                            <span className="truncate font-medium text-slate-800">{fileObj.original_filename}</span>
                            <span className="shrink-0 text-slate-500">
                              ({(fileObj.file_size / 1024).toFixed(0)} KB)
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveFile(field.key, fIdx)}
                            aria-label={`Remove ${fileObj.original_filename}`}
                            className="rounded-full p-1.5 text-slate-500 transition hover:bg-white hover:text-red-600"
                          >
                            <X className="size-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            }

            case "date":
            case "time":
            case "datetime":
              return (
                <input
                  type={field.type === "datetime" ? "datetime-local" : field.type}
                  value={String(value)}
                  disabled={field.disabled}
                  onChange={(e) => handleValueChange(field.key, e.target.value)}
                  className={inputClass(error)}
                />
              );

            case "email":
              return (
                <input
                  type="email"
                  value={String(value)}
                  placeholder={field.placeholder || "name@example.com"}
                  disabled={field.disabled}
                  readOnly={field.read_only}
                  onChange={(e) => handleValueChange(field.key, e.target.value)}
                  className={inputClass(error)}
                />
              );

            case "phone":
              return (
                <input
                  type="tel"
                  value={String(value)}
                  placeholder={field.placeholder || "+251 911 000 000"}
                  disabled={field.disabled}
                  readOnly={field.read_only}
                  onChange={(e) => handleValueChange(field.key, e.target.value)}
                  className={inputClass(error)}
                />
              );

            case "number":
            case "currency":
            case "percentage":
              return (
                <input
                  type="number"
                  value={value !== null && value !== undefined ? String(value) : ""}
                  placeholder={field.placeholder || "0"}
                  min={field.min}
                  max={field.max}
                  disabled={field.disabled}
                  readOnly={field.read_only}
                  onChange={(e) => handleValueChange(field.key, e.target.value ? Number(e.target.value) : "")}
                  className={inputClass(error)}
                />
              );

            default:
              return (
                <input
                  type={field.type === "password" ? "password" : "text"}
                  value={String(value)}
                  placeholder={field.placeholder || ""}
                  disabled={field.disabled}
                  readOnly={field.read_only}
                  onChange={(e) => handleValueChange(field.key, e.target.value)}
                  className={inputClass(error)}
                />
              );
          }
        })()}

        {/* Help text */}
        {field.help_text && <p className="text-[13px] text-slate-500">{field.help_text}</p>}

        {/* Error message */}
        {error && (
          <p className="flex items-center gap-1 pt-0.5 text-[13px] font-medium text-red-700">
            <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
            {error}
          </p>
        )}
      </div>
    );
  };

  // ─── Render: Section Component ───────────────────────────────────────
  const renderSection = (section: FormSection, sIdx: number, number: number) => {
    const hasHead = Boolean(section.title || section.description);
    return (
      <section
        key={section.id || sIdx}
        id={`form-section-${sIdx}`}
        aria-labelledby={section.title ? `form-section-${sIdx}-title` : undefined}
        className="scroll-mt-32"
      >
        {hasHead && (
          <div className="mb-5">
            {section.title && (
              <h3 id={`form-section-${sIdx}-title`} className="flex items-center gap-3 text-[19px] font-extrabold tracking-tight text-[#052B40]">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#073A55] text-sm font-bold text-white">
                  {number}
                </span>
                {section.title}
              </h3>
            )}
            {section.description && (
              <p className={cn("mt-1 text-sm leading-relaxed text-slate-500", section.title && "sm:ml-11")}>
                {section.description}
              </p>
            )}
          </div>
        )}

        <div className={cn("grid grid-cols-12 gap-5", section.title && "sm:ml-11")}>
          {section.fields?.map((f) => renderField(f, section.conditions))}
        </div>
      </section>
    );
  };

  const formBody = (
    <>
      {visibleSections.length > 0 ? (
        visibleSections.map(({ section, index }, n) => renderSection(section, index, n + 1))
      ) : (
        <div className="grid grid-cols-12 gap-5">
          {Array.isArray(schema.fields) && schema.fields.map((f) => renderField(f))}
        </div>
      )}
    </>
  );

  const submitButton = (
    <button
      type="submit"
      disabled={isSubmitting || Boolean(uploadingField)}
      className="inline-flex min-h-[54px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#E8C468] px-8 text-base font-extrabold text-[#052B40] shadow-[0_8px_20px_rgba(232,196,104,0.35)] transition hover:bg-[#dfb64f] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#073A55]/30 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
    >
      {isSubmitting ? (
        <>
          <Loader2 className="size-5 animate-spin" aria-hidden="true" />
          Submitting registration…
        </>
      ) : (
        <>
          Complete Registration
          <ChevronRight className="size-5" aria-hidden="true" />
        </>
      )}
    </button>
  );

  const requiredNote = (
    <p className="text-sm text-slate-500">
      Fields marked <span className="font-bold text-red-700">*</span> are required.
    </p>
  );

  // ─── Plain layout (form builder preview) ─────────────────────────────
  if (variant !== "page") {
    return (
      <form onSubmit={handleSubmit} className="space-y-9">
        {formBody}
        <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:flex-row">
          {requiredNote}
          {submitButton}
        </div>
      </form>
    );
  }

  // ─── Page layout (/register) ─────────────────────────────────────────
  const formCard = (
    <form
      onSubmit={handleSubmit}
      className="min-w-0 overflow-hidden rounded-[20px] border border-slate-200 bg-white shadow-[0_10px_28px_rgba(3,30,45,0.06)]"
    >
      {header}
      <div className="space-y-10 px-5 py-7 sm:px-9">{formBody}</div>
      <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-200 bg-slate-50 px-5 py-5 sm:flex-row sm:px-9">
        {requiredNote}
        {submitButton}
      </div>
    </form>
  );

  if (!showRail) {
    return (
      <div className="space-y-5">
        {formCard}
        {aside}
      </div>
    );
  }

  return (
    <div className="grid items-start gap-7 lg:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="hidden flex-col gap-4 lg:sticky lg:top-[calc(var(--public-nav-h,88px)+20px)] lg:flex">
        <nav aria-label="Form sections" className="rounded-[18px] border border-slate-200 bg-white p-5">
          <div className="text-xs font-bold uppercase tracking-[0.06em] text-slate-500">
            {cardTitle ? `${cardTitle} form` : "Your progress"}
          </div>
          <div
            role="progressbar"
            aria-label="Form progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progressPct}
            className="mb-4 mt-3 h-2 overflow-hidden rounded-full bg-slate-200"
          >
            <div className="h-full rounded-full bg-[#E8C468] transition-all" style={{ width: `${progressPct}%` }} />
          </div>
          <ol className="flex flex-col gap-1">
            {visibleSections.map(({ section, index }, n) => {
              const done = doneFlags[n];
              const current = n === currentIdx;
              return (
                <li key={section.id || index}>
                  <a
                    href={`#form-section-${index}`}
                    aria-current={current ? "step" : undefined}
                    className={cn(
                      "flex items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-[15px] transition hover:bg-slate-50",
                      current ? "bg-[#FBF5E3] font-bold text-[#052B40] hover:bg-[#FBF5E3]" : "text-slate-700"
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold",
                        done ? "bg-emerald-600 text-white" : current ? "bg-[#073A55] text-white" : "bg-slate-200 text-slate-600"
                      )}
                    >
                      {done ? <Check className="size-3.5" aria-label="Done" /> : n + 1}
                    </span>
                    <span className="min-w-0 truncate">{section.title || `Step ${n + 1}`}</span>
                  </a>
                </li>
              );
            })}
          </ol>
        </nav>
        {aside}
      </aside>

      {formCard}

      {aside && <div className="lg:hidden">{aside}</div>}
    </div>
  );
}
