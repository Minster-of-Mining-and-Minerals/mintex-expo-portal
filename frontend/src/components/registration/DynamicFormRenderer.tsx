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
} from "lucide-react";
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
}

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

  // ─── Render: Success Confirmation Screen ──────────────────────────────
  if (submissionSuccess) {
    return (
      <div className="bg-white rounded-xl p-8 md:p-12 border border-slate-100 max-w-2xl mx-auto text-center animate-in fade-in zoom-in-95 duration-300">
        <div className="w-20 h-20 bg-emerald-100 text-green-700 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
          <CheckCircle2 className="w-12 h-12" />
        </div>

        <span className="bg-amber-50 text-golden-deep font-medium text-xs px-4 py-1.5 rounded-full">
          Registration Confirmed
        </span>

        <h2 className="text-2xl sm:text-[28px] font-bold text-slate-700 mt-4 mb-2 tabular-nums">
          Thank You, {submissionSuccess.applicant_name}!
        </h2>

        <p className="text-slate-600 text-sm md:text-base max-w-md mx-auto mb-8 leading-relaxed">
          Your registration for <span className="font-semibold text-slate-800">{cardTitle || submissionSuccess.card_title}</span> has been received and is being processed by the Mintex 2025 organizing committee.
        </p>

        {/* Reference Number Card */}
        <div className="bg-slate-50 border-2 border-dashed border-amber-200 rounded-xl p-6 mb-8 text-center relative group">
          <div className="text-xs text-slate-500 mb-1 font-medium">
            Your Official Reference Number
          </div>
          <div className="text-xl sm:text-2xl font-bold text-slate-700 select-all font-mono">
            {submissionSuccess.reference_number}
          </div>
          <button
            type="button"
            onClick={handleCopyRef}
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-golden-deep hover:text-[#97730e] bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm transition"
          >
            {copiedRef ? <Check className="w-3.5 h-3.5 text-green-700" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedRef ? "Copied!" : "Copy Reference"}
          </button>
        </div>

        {/* Booth held for this registration */}
        {submissionSuccess.booth && (
          <div className="mb-8 rounded-xl border-2 border-emerald-600 bg-emerald-50 p-4 text-left sm:p-5">
            <div className="text-xs font-semibold uppercase tracking-wide text-emerald-800">Your booth is held</div>
            <div className="mt-1 text-lg font-bold text-slate-800">Booth {submissionSuccess.booth.label}</div>
            <p className="mt-1 text-sm text-slate-700">
              We keep it for you while we review your registration. It is confirmed when your registration is approved.
            </p>
          </div>
        )}

        {/* Sponsorship Package & Payment Requirement Banner */}
        {submissionSuccess.sponsorship_level && (
          <div className="text-slate-900 rounded-xl p-4 sm:p-6 mb-8 text-left border border-border relative overflow-hidden bg-slate-50">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="text-xs font-medium text-golden-deep bg-amber-100 px-3 py-1 rounded-full">
                Sponsorship Package
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-200">
                Payment: {submissionSuccess.payment_status || "NOT_PAID"}
              </span>
            </div>
            <div className="text-xl sm:text-2xl font-bold text-slate-900 mb-1">
              {submissionSuccess.sponsorship_level.name}
            </div>
            <div className="text-2xl font-bold text-primary mb-3 tabular-nums">
              {submissionSuccess.sponsorship_level.currency}{" "}
              {submissionSuccess.sponsorship_level.amount.toLocaleString()}
            </div>
            {submissionSuccess.sponsorship_level.payment_terms && (
              <p className="text-xs text-slate-600 leading-relaxed border-t border-border pt-3">
                <span className="font-semibold text-golden-deep">Payment Terms: </span>
                {submissionSuccess.sponsorship_level.payment_terms}
              </p>
            )}
          </div>
        )}

        {/* Submission Details */}
        <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100 text-left text-sm mb-8 overflow-hidden shadow-sm">
          <div className="flex justify-between px-4 py-3">
            <span className="text-slate-500">Applicant:</span>
            <span className="font-semibold text-slate-800">{submissionSuccess.applicant_name}</span>
          </div>
          {submissionSuccess.applicant_email && (
            <div className="flex justify-between px-4 py-3">
              <span className="text-slate-500">Email:</span>
              <span className="font-semibold text-slate-800">{submissionSuccess.applicant_email}</span>
            </div>
          )}
          <div className="flex justify-between px-4 py-3">
            <span className="text-slate-500">Status:</span>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
              {submissionSuccess.status || "SUBMITTED"}
            </span>
          </div>
          <div className="flex justify-between px-4 py-3">
            <span className="text-slate-500">Submitted At:</span>
            <span className="font-medium text-slate-700">
              {new Date(submissionSuccess.submitted_at || Date.now()).toLocaleString()}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl border border-slate-300 text-slate-700 font-medium hover:bg-slate-50 transition text-sm"
          >
            <Printer className="w-4 h-4" />
            Print Confirmation
          </button>
          <button
            type="button"
            onClick={() => {
              setSubmissionSuccess(null);
              setFormValues(initialValues);
              setUploadedFiles({});
            }}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-primary text-white font-medium hover:bg-primary/90 transition text-sm shadow-md"
          >
            Submit Another Registration
          </button>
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
        <div key={field.key} className="col-span-12 pt-4 pb-2 border-b border-slate-100">
          <h4 className="text-lg font-bold text-slate-700">{field.label}</h4>
          {field.help_text && <p className="text-xs text-slate-500 mt-1">{field.help_text}</p>}
        </div>
      );
    }

    if (field.type === "description") {
      return (
        <div key={field.key} className="col-span-12 text-sm text-slate-600 bg-slate-50 p-4 rounded-xl border border-slate-100">
          {field.label}
        </div>
      );
    }

    if (field.type === "divider") {
      return (
        <div key={field.key} className="col-span-12 py-2">
          <hr className="border-slate-200" />
        </div>
      );
    }

    return (
      <div key={field.key} id={`field-${field.key}`} className={`${widthClass} space-y-1.5`}>
        {/* Label */}
        {field.type !== "consent" && (
          <label className="block text-sm font-semibold text-slate-700">
            {field.label}
            {field.required && <span className="text-red-500 ml-1">*</span>}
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
                  className={`w-full px-4 py-3 rounded-xl border ${
                    error ? "border-red-400 focus:ring-red-200" : "border-slate-200 focus:border-ring focus:ring-ring/30"
                  } focus:ring-2 outline-none transition bg-slate-50 focus:bg-white text-sm`}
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
                  className={`w-full px-4 py-3 rounded-xl border ${
                    error ? "border-red-400 focus:ring-red-200" : "border-slate-200 focus:border-ring focus:ring-ring/30"
                  } focus:ring-2 outline-none transition bg-slate-50 focus:bg-white text-sm cursor-pointer`}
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
                <div className="flex flex-wrap gap-4 pt-1">
                  {field.options?.map((opt, idx) => {
                    const isChecked = String(value) === String(opt.value);
                    return (
                      <label
                        key={idx}
                        className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border cursor-pointer text-sm font-medium transition ${
                          isChecked
                            ? "bg-amber-50 border-ring text-slate-700"
                            : "border-slate-200 hover:bg-slate-50 text-slate-700"
                        }`}
                      >
                        <input
                          type="radio"
                          name={field.key}
                          value={opt.value}
                          checked={isChecked}
                          onChange={() => handleValueChange(field.key, opt.value)}
                          className="w-4 h-4 text-golden-deep focus:ring-[#b88f14]"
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
                <div className="flex flex-wrap gap-3 pt-1">
                  {field.options?.map((opt, idx) => {
                    const isChecked = selectedArr.includes(opt.value);
                    return (
                      <label
                        key={idx}
                        className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border cursor-pointer text-xs sm:text-sm font-medium transition ${
                          isChecked
                            ? "bg-amber-50 border-ring text-slate-700"
                            : "border-slate-200 hover:bg-slate-50 text-slate-700"
                        }`}
                      >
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
                          className="w-4 h-4 rounded text-golden-deep focus:ring-[#b88f14]"
                        />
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
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(value)}
                      onChange={(e) => handleValueChange(field.key, e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#b88f14]" />
                    <span className="ml-3 text-sm font-medium text-slate-700">
                      {value ? "Yes" : "No"}
                    </span>
                  </label>
                </div>
              );

            case "consent":
              return (
                <label className="flex items-start gap-3 pt-2 cursor-pointer group">
                  <input
                    type="checkbox"
                    checked={Boolean(value)}
                    onChange={(e) => handleValueChange(field.key, e.target.checked)}
                    className="w-5 h-5 mt-0.5 rounded text-golden-deep focus:ring-[#b88f14] cursor-pointer"
                  />
                  <span className="text-xs sm:text-sm text-slate-700 leading-relaxed group-hover:text-black">
                    {field.label}
                    {field.required && <span className="text-red-500 ml-1">*</span>}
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
                <div className="space-y-3">
                  <div
                    className={`border-2 border-dashed ${
                      error ? "border-red-300 bg-red-50/20" : "border-slate-200 bg-slate-50 hover:bg-slate-100/50"
                    } rounded-xl p-6 text-center transition cursor-pointer relative`}
                  >
                    <input
                      type="file"
                      disabled={isUploading}
                      onChange={(e) => handleFileUpload(field.key, e.target.files)}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    />
                    {isUploading ? (
                      <div className="flex flex-col items-center justify-center py-2">
                        <Loader2 className="w-8 h-8 text-golden-deep animate-spin mb-2" />
                        <span className="text-xs font-semibold text-slate-600">Uploading file to secure storage...</span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-2">
                        <div className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center text-golden-deep mb-2 border border-slate-100">
                          <Upload className="w-5 h-5" />
                        </div>
                        <span className="text-xs sm:text-sm font-semibold text-slate-700">
                          Click or drag file to upload
                        </span>
                        <span className="text-[11px] text-slate-500 mt-1">
                          PDF, Word, Excel, Images up to 25MB
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Uploaded File List */}
                  {currentFiles.length > 0 && (
                    <div className="space-y-2">
                      {currentFiles.map((fileObj, fIdx) => (
                        <div
                          key={fIdx}
                          className="flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs shadow-sm"
                        >
                          <div className="flex items-center gap-2 truncate">
                            <FileText className="w-4 h-4 text-golden-deep shrink-0" />
                            <span className="font-medium text-slate-700 truncate">
                              {fileObj.original_filename}
                            </span>
                            <span className="text-slate-500 shrink-0">
                              ({(fileObj.file_size / 1024).toFixed(0)} KB)
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveFile(field.key, fIdx)}
                            className="text-slate-500 hover:text-red-500 p-1 transition"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            }

            case "date":
              return (
                <input
                  type="date"
                  value={String(value)}
                  disabled={field.disabled}
                  onChange={(e) => handleValueChange(field.key, e.target.value)}
                  className={`w-full px-4 py-3 rounded-xl border ${
                    error ? "border-red-400 focus:ring-red-200" : "border-slate-200 focus:border-ring focus:ring-ring/30"
                  } focus:ring-2 outline-none transition bg-slate-50 focus:bg-white text-sm`}
                />
              );

            case "time":
              return (
                <input
                  type="time"
                  value={String(value)}
                  disabled={field.disabled}
                  onChange={(e) => handleValueChange(field.key, e.target.value)}
                  className={`w-full px-4 py-3 rounded-xl border ${
                    error ? "border-red-400 focus:ring-red-200" : "border-slate-200 focus:border-ring focus:ring-ring/30"
                  } focus:ring-2 outline-none transition bg-slate-50 focus:bg-white text-sm`}
                />
              );

            case "datetime":
              return (
                <input
                  type="datetime-local"
                  value={String(value)}
                  disabled={field.disabled}
                  onChange={(e) => handleValueChange(field.key, e.target.value)}
                  className={`w-full px-4 py-3 rounded-xl border ${
                    error ? "border-red-400 focus:ring-red-200" : "border-slate-200 focus:border-ring focus:ring-ring/30"
                  } focus:ring-2 outline-none transition bg-slate-50 focus:bg-white text-sm`}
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
                  className={`w-full px-4 py-3 rounded-xl border ${
                    error ? "border-red-400 focus:ring-red-200" : "border-slate-200 focus:border-ring focus:ring-ring/30"
                  } focus:ring-2 outline-none transition bg-slate-50 focus:bg-white text-sm`}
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
                  className={`w-full px-4 py-3 rounded-xl border ${
                    error ? "border-red-400 focus:ring-red-200" : "border-slate-200 focus:border-ring focus:ring-ring/30"
                  } focus:ring-2 outline-none transition bg-slate-50 focus:bg-white text-sm`}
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
                  className={`w-full px-4 py-3 rounded-xl border ${
                    error ? "border-red-400 focus:ring-red-200" : "border-slate-200 focus:border-ring focus:ring-ring/30"
                  } focus:ring-2 outline-none transition bg-slate-50 focus:bg-white text-sm`}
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
                  className={`w-full px-4 py-3 rounded-xl border ${
                    error ? "border-red-400 focus:ring-red-200" : "border-slate-200 focus:border-ring focus:ring-ring/30"
                  } focus:ring-2 outline-none transition bg-slate-50 focus:bg-white text-sm`}
                />
              );
          }
        })()}

        {/* Help text */}
        {field.help_text && <p className="text-xs text-slate-500">{field.help_text}</p>}

        {/* Error message */}
        {error && (
          <p className="text-xs text-red-500 font-medium flex items-center gap-1 pt-0.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {error}
          </p>
        )}
      </div>
    );
  };

  // ─── Render: Section Component ───────────────────────────────────────
  const renderSection = (section: FormSection, sIdx: number) => {
    if (section.conditions && !isFieldVisible({ key: section.id, label: section.title, type: "text", conditions: section.conditions }, formValues)) {
      return null;
    }

    return (
      <div key={section.id || sIdx} className="space-y-6 pt-4 first:pt-0">
        {(section.title || section.description) && (
          <div className="border-b border-slate-100 pb-3">
            {section.title && (
              <h3 className="text-xl font-bold text-slate-700 tracking-tight">
                {section.title}
              </h3>
            )}
            {section.description && (
              <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                {section.description}
              </p>
            )}
          </div>
        )}

        <div className="grid grid-cols-12 gap-5">
          {section.fields?.map((f) => renderField(f, section.conditions))}
        </div>
      </div>
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Sections */}
      {Array.isArray(schema.sections) && schema.sections.length > 0 ? (
        schema.sections.map((sec, idx) => renderSection(sec, idx))
      ) : (
        <div className="grid grid-cols-12 gap-5">
          {Array.isArray(schema.fields) && schema.fields.map((f) => renderField(f))}
        </div>
      )}

      {/* Submit Button */}
      <div className="pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-xs text-slate-500">
          Fields marked with <span className="text-red-500 font-bold">*</span> are mandatory.
        </div>

        <button
          type="submit"
          disabled={isSubmitting || Boolean(uploadingField)}
          className="w-full sm:w-auto px-8 py-4 rounded-xl text-white font-bold text-base border border-border transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer bg-primary hover:bg-primary/90"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Submitting Registration...
            </>
          ) : (
            <>
              Complete Registration
              <ChevronRight className="w-5 h-5" />
            </>
          )}
        </button>
      </div>
    </form>
  );
}
