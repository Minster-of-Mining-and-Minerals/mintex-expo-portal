"use client";

import React, { useState, use } from "react";
import { Link } from "@/i18n/navigation";
import {
  useGetRegistrationFormByIdQuery,
  useUpdateRegistrationFormSchemaMutation,
  useUpdateRegistrationFormStatusMutation,
} from "@/redux/api/registrationApi";
import {
  FormField,
  FormSection,
  FieldType,
  ConditionOperator,
  RegistrationForm,
} from "@/redux/types/registration";
import { DynamicFormRenderer } from "@/components/registration/DynamicFormRenderer";
import {
  ArrowLeft,
  Save,
  Eye,
  Plus,
  Trash2,
  MoveUp,
  MoveDown,
  GripVertical,
  CheckCircle2,
  Sliders,
  Type,
  Hash,
  Mail,
  Phone,
  FileText,
  ListFilter,
  CheckSquare,
  Calendar,
  Upload,
  User,
  MapPin,
  DollarSign,
  ShieldCheck,
  AlertCircle,
  HelpCircle,
  Loader2,
  X,
} from "lucide-react";
import { toast } from "react-toastify";

// Field palette categories
const PALETTE_GROUPS: Array<{
  category: string;
  items: Array<{ type: FieldType; label: string; icon: React.ComponentType<{ className?: string }> }>;
}> = [
  {
    category: "Basic Inputs",
    items: [
      { type: "text", label: "Single-line Text", icon: Type },
      { type: "textarea", label: "Multi-line Text", icon: FileText },
      { type: "email", label: "Email Address", icon: Mail },
      { type: "phone", label: "Phone Number", icon: Phone },
      { type: "number", label: "Number", icon: Hash },
      { type: "url", label: "Website URL", icon: Type },
    ],
  },
  {
    category: "Selection & Options",
    items: [
      { type: "select", label: "Dropdown Select", icon: ListFilter },
      { type: "radio", label: "Radio Buttons", icon: CheckSquare },
      { type: "checkboxes", label: "Checkboxes", icon: CheckSquare },
      { type: "multi_select", label: "Multi-select", icon: ListFilter },
      { type: "boolean", label: "Yes / No Toggle", icon: CheckCircle2 },
      { type: "country", label: "Country Selector", icon: MapPin },
    ],
  },
  {
    category: "Date & Time",
    items: [
      { type: "date", label: "Date Picker", icon: Calendar },
      { type: "time", label: "Time Picker", icon: Calendar },
      { type: "datetime", label: "Date & Time", icon: Calendar },
    ],
  },
  {
    category: "Files & Documents",
    items: [
      { type: "document", label: "Document Upload", icon: Upload },
      { type: "image", label: "Image Upload", icon: Upload },
      { type: "pdf", label: "PDF Document", icon: Upload },
    ],
  },
  {
    category: "Advanced & Layout",
    items: [
      { type: "full_name", label: "Full Name", icon: User },
      { type: "address", label: "Physical Address", icon: MapPin },
      { type: "currency", label: "Currency Amount", icon: DollarSign },
      { type: "consent", label: "Consent Checkbox", icon: ShieldCheck },
      { type: "section_heading", label: "Section Heading", icon: Type },
      { type: "description", label: "Instruction Text", icon: HelpCircle },
      { type: "divider", label: "Divider Line", icon: Hash },
    ],
  },
];

function generateFieldKey(label: string): string {
  return label
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "_")
    .replace(/[^\w]/g, "")
    .substring(0, 30);
}

function extractInitialSections(form: RegistrationForm): FormSection[] {
  const def = form.currentVersion?.schema_definition;
  if (def && Array.isArray(def.sections) && def.sections.length > 0) {
    return def.sections;
  }
  if (def && Array.isArray(def.fields) && def.fields.length > 0) {
    return [
      {
        id: "sec_default",
        title: "General Information",
        description: "",
        fields: def.fields,
      },
    ];
  }
  return [
    {
      id: "sec_default",
      title: "Section 1",
      description: "Configure fields below",
      fields: [],
    },
  ];
}

export default function FormDesignerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data: form, isLoading, refetch } = useGetRegistrationFormByIdQuery(id);

  if (isLoading || !form) {
    return (
      <div className="h-[80vh] flex flex-col items-center justify-center text-center">
        <Loader2 className="w-10 h-10 text-[#b88f14] animate-spin mb-3" />
        <p className="text-sm font-semibold text-gray-600">Loading Form Designer Canvas...</p>
      </div>
    );
  }

  return (
    <FormDesignerCanvas
      key={`${form.id}_v${form.currentVersion?.version_number || 1}`}
      form={form}
      refetch={refetch}
    />
  );
}

function FormDesignerCanvas({
  form,
  refetch,
}: {
  form: RegistrationForm;
  refetch: () => void;
}) {
  const id = form.id;
  const [updateSchema, { isLoading: isSaving }] = useUpdateRegistrationFormSchemaMutation();
  const [updateStatus] = useUpdateRegistrationFormStatusMutation();

  // Working schema state
  const [sections, setSections] = useState<FormSection[]>(() => extractInitialSections(form));
  const [activeSectionId, setActiveSectionId] = useState<string>(() => sections[0]?.id || "sec_default");
  const [selectedFieldKey, setSelectedFieldKey] = useState<string | null>(null);
  const [inspectorTab, setInspectorTab] = useState<"general" | "options" | "validation" | "conditions">("general");

  // Preview modal
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [changelogNote, setChangelogNote] = useState("");
  const [forceNewVersion, setForceNewVersion] = useState(false);

  // All fields flattened for conditional selector
  const allFlattenedFields: FormField[] = [];
  sections.forEach((sec) => {
    sec.fields?.forEach((f) => {
      if (!["section_heading", "description", "divider"].includes(f.type)) {
        allFlattenedFields.push(f);
      }
    });
  });

  // Find currently selected field and its section
  let selectedFieldData: { field: FormField; sectionId: string } | null = null;
  if (selectedFieldKey) {
    for (const sec of sections) {
      const field = sec.fields?.find((f) => f.key === selectedFieldKey);
      if (field) {
        selectedFieldData = { field, sectionId: sec.id };
        break;
      }
    }
  }

  // Section manipulation
  const handleAddSection = () => {
    const newId = `sec_${Date.now()}`;
    const newSection: FormSection = {
      id: newId,
      title: `Section ${sections.length + 1}`,
      description: "",
      fields: [],
    };
    setSections((prev) => [...prev, newSection]);
    setActiveSectionId(newId);
  };

  const handleDeleteSection = (secId: string) => {
    if (sections.length <= 1) {
      toast.error("Form must have at least one section.");
      return;
    }
    if (!confirm("Are you sure you want to delete this section and its fields?")) return;
    setSections((prev) => prev.filter((s) => s.id !== secId));
    if (activeSectionId === secId) {
      const remaining = sections.filter((s) => s.id !== secId);
      setActiveSectionId(remaining[0]?.id || "");
    }
  };

  const handleMoveSection = (index: number, direction: "up" | "down") => {
    const targetIdx = direction === "up" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= sections.length) return;
    setSections((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[targetIdx];
      copy[targetIdx] = temp;
      return copy;
    });
  };

  // Field manipulation
  const handleAddFieldFromPalette = (type: string, label: string) => {
    const targetSecId = activeSectionId || sections[0]?.id;
    if (!targetSecId) return;

    const baseKey = generateFieldKey(label);
    let uniqueKey = baseKey;
    let counter = 1;
    while (allFlattenedFields.some((f) => f.key === uniqueKey)) {
      uniqueKey = `${baseKey}_${counter++}`;
    }

    const defaultOptions =
      ["select", "radio", "checkboxes", "multi_select"].includes(type)
        ? [
            { label: "Option 1", value: "opt_1" },
            { label: "Option 2", value: "opt_2" },
          ]
        : undefined;

    const newField: FormField = {
      key: uniqueKey,
      label,
      type: type as FieldType,
      required: false,
      width: ["textarea", "consent", "description", "divider", "section_heading"].includes(type) ? "full" : "1/2",
      options: defaultOptions,
    };

    setSections((prev) =>
      prev.map((sec) =>
        sec.id === targetSecId
          ? { ...sec, fields: [...(sec.fields || []), newField] }
          : sec
      )
    );

    setSelectedFieldKey(newField.key);
    toast.success(`Added "${label}" to canvas`);
  };

  const handleDeleteField = (fieldKey: string) => {
    setSections((prev) =>
      prev.map((sec) => ({
        ...sec,
        fields: sec.fields?.filter((f) => f.key !== fieldKey) || [],
      }))
    );
    if (selectedFieldKey === fieldKey) {
      setSelectedFieldKey(null);
    }
  };

  const handleMoveField = (sectionId: string, index: number, direction: "up" | "down") => {
    const targetIdx = direction === "up" ? index - 1 : index + 1;
    setSections((prev) =>
      prev.map((sec) => {
        if (sec.id !== sectionId) return sec;
        const fields = [...(sec.fields || [])];
        if (targetIdx < 0 || targetIdx >= fields.length) return sec;
        const temp = fields[index];
        fields[index] = fields[targetIdx];
        fields[targetIdx] = temp;
        return { ...sec, fields };
      })
    );
  };

  const handleUpdateFieldProperty = (key: string, updates: Partial<FormField>) => {
    setSections((prev) =>
      prev.map((sec) => ({
        ...sec,
        fields: sec.fields?.map((f) => (f.key === key ? { ...f, ...updates } : f)) || [],
      }))
    );
  };

  // Save changes
  const handleSaveSchema = async (asActive: boolean = false) => {
    // Basic verification: check duplicate keys
    const keysSeen = new Set<string>();
    for (const f of allFlattenedFields) {
      if (keysSeen.has(f.key)) {
        toast.error(`Duplicate field key detected: "${f.key}". Each field must have a unique key.`);
        setSelectedFieldKey(f.key);
        return;
      }
      keysSeen.add(f.key);
    }

    try {
      const res = await updateSchema({
        id,
        schema_definition: { sections },
        changelog: changelogNote.trim() || undefined,
        force_new_version: forceNewVersion,
        update_assigned_cards: true,
      }).unwrap();

      if (asActive && form.status !== "ACTIVE") {
        await updateStatus({ id, status: "ACTIVE" }).unwrap();
      }

      toast.success("Form layout saved successfully!");
      setChangelogNote("");
      refetch();
    } catch (err: unknown) {
      console.error("Save schema error:", err);
      const errorMsg =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to save schema";
      toast.error(errorMsg);
    }
  };

  const currentVersionNum = form.currentVersion?.version_number || 1;
  const isFormActive = form.status === "ACTIVE";

  return (
    <div className="flex flex-col h-[calc(100vh-80px)] overflow-hidden bg-[#07101E]">
      {/* Top Designer Toolbar */}
      <header className="bg-[#0D1829] border-b border-[rgba(212,175,55,0.25)] px-6 py-3.5 flex items-center justify-between shrink-0 shadow-lg z-30 text-white">
        <div className="flex items-center gap-4">
          <Link
            href="/registrations/forms"
            className="p-2 rounded-xl text-[#9CA3AF] hover:text-white hover:bg-[rgba(212,175,55,0.15)] transition"
            title="Back to Forms"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>

          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-lg font-extrabold text-white truncate max-w-sm sm:max-w-md">
                {form.title}
              </h1>
              <span className="bg-blue-500/20 text-blue-300 text-xs font-bold px-2.5 py-0.5 rounded-full border border-blue-500/30 font-mono">
                v{currentVersionNum}
              </span>
              <span
                className={`text-[11px] font-bold px-2 py-0.5 rounded-full uppercase ${
                  isFormActive
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                    : "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                }`}
              >
                {form.status}
              </span>
            </div>
            <div className="text-xs text-[#9CA3AF] font-mono mt-0.5">
              Slug: /{form.slug} • {allFlattenedFields.length} configured fields
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3">
          {isFormActive && (
            <div className="hidden lg:flex items-center gap-1.5 text-xs text-amber-300 bg-amber-500/15 border border-amber-500/30 px-3 py-1.5 rounded-xl">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 text-amber-400" />
              <span>Editing active form creates a new version upon save</span>
            </div>
          )}

          <label className="hidden sm:flex items-center gap-1.5 text-xs text-[#D1D5DB] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={forceNewVersion}
              onChange={(e) => setForceNewVersion(e.target.checked)}
              className="rounded text-[#D4AF37] focus:ring-[#D4AF37]"
            />
            <span>Force new version</span>
          </label>

          <button
            type="button"
            onClick={() => setIsPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[rgba(212,175,55,0.35)] bg-[#0A1628]/80 text-white hover:bg-[rgba(212,175,55,0.15)] hover:border-[#D4AF37] font-semibold text-xs transition shadow-sm cursor-pointer"
          >
            <Eye className="w-4 h-4 text-[#F0D77A]" />
            Live Preview
          </button>

          <button
            type="button"
            onClick={() => handleSaveSchema(false)}
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#C5A028] hover:from-[#C5A028] hover:to-[#A88419] text-white font-semibold text-xs transition shadow-md border border-[rgba(212,175,55,0.4)] disabled:opacity-50 cursor-pointer"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Form
          </button>
        </div>
      </header>

      {/* 3-Panel Designer Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* =========================================================================
            PANEL 1 (LEFT): Field Types Palette
           ========================================================================= */}
        <aside className="w-72 bg-[#0D1829] border-r border-[rgba(212,175,55,0.25)] flex flex-col shrink-0 overflow-y-auto z-20 text-white">
          <div className="p-4 border-b border-[rgba(212,175,55,0.2)] sticky top-0 bg-[#0D1829]/95 backdrop-blur-sm z-10">
            <div className="text-xs font-bold uppercase tracking-wider text-[#F0D77A]">
              Field Palette
            </div>
            <p className="text-[11px] text-[#9CA3AF] mt-0.5">
              Click any element to append to current section
            </p>
          </div>

          <div className="p-3 space-y-6">
            {PALETTE_GROUPS.map((grp, gIdx) => (
              <div key={gIdx} className="space-y-1.5">
                <div className="text-[10px] uppercase tracking-wider font-extrabold text-[#9CA3AF] px-2">
                  {grp.category}
                </div>
                <div className="grid grid-cols-1 gap-1">
                  {grp.items.map((item, iIdx) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={iIdx}
                        type="button"
                        onClick={() => handleAddFieldFromPalette(item.type, item.label)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-left hover:bg-[rgba(212,175,55,0.15)] text-[#D1D5DB] hover:text-white text-xs font-medium transition group border border-transparent hover:border-[rgba(212,175,55,0.3)] cursor-pointer"
                      >
                        <div className="w-6 h-6 rounded-lg bg-[#07101E] text-[#F0D77A] group-hover:bg-[#D4AF37]/20 flex items-center justify-center transition">
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <span className="truncate">{item.label}</span>
                        <Plus className="w-3.5 h-3.5 text-[#9CA3AF] group-hover:text-[#F0D77A] ml-auto" />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* =========================================================================
            PANEL 2 (CENTER): Visual Form Canvas
           ========================================================================= */}
        <main className="flex-1 bg-[#07101E] overflow-y-auto p-6 md:p-8 space-y-6">
          <div className="max-w-3xl mx-auto space-y-6">
            {/* Sections */}
            {sections.map((section, sIdx) => {
              const isSectionActive = activeSectionId === section.id;
              return (
                <div
                  key={section.id}
                  onClick={() => setActiveSectionId(section.id)}
                  className={`bg-[#0D1829] rounded-3xl p-6 md:p-8 shadow-xl border transition-all duration-200 text-white ${
                    isSectionActive
                      ? "border-[#D4AF37] ring-2 ring-[#D4AF37]/20"
                      : "border-[rgba(212,175,55,0.25)] hover:border-[rgba(212,175,55,0.4)]"
                  }`}
                >
                  {/* Section Header Controls */}
                  <div className="flex items-start justify-between gap-4 pb-4 border-b border-[rgba(212,175,55,0.2)] mb-6">
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#F0D77A] bg-[rgba(212,175,55,0.15)] px-2.5 py-0.5 rounded-full border border-[rgba(212,175,55,0.3)]">
                          Section {sIdx + 1}
                        </span>
                        {section.conditions && (
                          <span className="text-[10px] font-semibold text-purple-300 bg-purple-500/20 px-2 py-0.5 rounded-full border border-purple-500/30">
                            Conditional Section
                          </span>
                        )}
                      </div>

                      <input
                        type="text"
                        value={section.title}
                        onChange={(e) => {
                          const val = e.target.value;
                          setSections((prev) =>
                            prev.map((s) => (s.id === section.id ? { ...s, title: val } : s))
                          );
                        }}
                        placeholder="Section Title..."
                        className="text-lg font-bold text-white bg-transparent w-full border-b border-transparent hover:border-[rgba(212,175,55,0.3)] focus:border-[#D4AF37] outline-none pb-1 transition"
                      />

                      <input
                        type="text"
                        value={section.description || ""}
                        onChange={(e) => {
                          const val = e.target.value;
                          setSections((prev) =>
                            prev.map((s) => (s.id === section.id ? { ...s, description: val } : s))
                          );
                        }}
                        placeholder="Optional section description or instructions..."
                        className="text-xs text-[#9CA3AF] bg-transparent w-full border-b border-transparent hover:border-[rgba(212,175,55,0.3)] focus:border-[#D4AF37] outline-none pb-1 transition"
                      />
                    </div>

                    {/* Section Order & Delete Actions */}
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMoveSection(sIdx, "up");
                        }}
                        disabled={sIdx === 0}
                        className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-white hover:bg-[rgba(212,175,55,0.15)] disabled:opacity-30"
                        title="Move Section Up"
                      >
                        <MoveUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMoveSection(sIdx, "down");
                        }}
                        disabled={sIdx === sections.length - 1}
                        className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-white hover:bg-[rgba(212,175,55,0.15)] disabled:opacity-30"
                        title="Move Section Down"
                      >
                        <MoveDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteSection(section.id);
                        }}
                        className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-rose-400 hover:bg-rose-500/10"
                        title="Delete Section"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Fields in Section */}
                  <div className="space-y-3">
                    {section.fields?.length === 0 ? (
                      <div className="border-2 border-dashed border-[rgba(212,175,55,0.2)] rounded-2xl p-8 text-center bg-[#07101E]">
                        <Type className="w-8 h-8 text-[#9CA3AF] mx-auto mb-2" />
                        <div className="text-xs font-semibold text-white">This section has no fields yet</div>
                        <p className="text-[11px] text-[#9CA3AF] mt-0.5">
                          Click any field type from the Left Palette to add fields here.
                        </p>
                      </div>
                    ) : (
                      section.fields?.map((field, fIdx) => {
                        const isSelected = selectedFieldKey === field.key;
                        const hasConditions =
                          field.conditions &&
                          Array.isArray(field.conditions.rules) &&
                          field.conditions.rules.length > 0;

                        return (
                          <div
                            key={field.key}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedFieldKey(field.key);
                            }}
                            className={`p-4 rounded-2xl border transition-all duration-200 cursor-pointer flex items-center justify-between gap-3 ${
                              isSelected
                                ? "bg-[rgba(212,175,55,0.15)] border-[#D4AF37] shadow-md ring-1 ring-[#D4AF37]"
                                : "bg-[#07101E] hover:bg-[#0A1628] border-[rgba(212,175,55,0.2)]"
                            }`}
                          >
                            <div className="flex items-center gap-3 truncate">
                              <GripVertical className="w-4 h-4 text-[#9CA3AF] shrink-0 cursor-grab" />
                              <div className="space-y-1 truncate">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-sm text-white truncate">
                                    {field.label}
                                  </span>
                                  {field.required && (
                                    <span className="text-rose-400 text-xs font-bold" title="Required field">
                                      *
                                    </span>
                                  )}
                                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[rgba(212,175,55,0.15)] text-[#F0D77A] border border-[rgba(212,175,55,0.3)] font-mono">
                                    {field.type}
                                  </span>
                                  <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-[#0D1829] text-[#9CA3AF]">
                                    {field.width || "1/2"}
                                  </span>
                                </div>
                                <div className="text-[11px] text-[#9CA3AF] font-mono truncate">
                                  key: {field.key}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {hasConditions && (
                                <span className="text-[10px] font-bold text-purple-300 bg-purple-500/20 px-2 py-0.5 rounded-full border border-purple-500/30">
                                  Conditional
                                </span>
                              )}

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleMoveField(section.id, fIdx, "up");
                                }}
                                disabled={fIdx === 0}
                                className="p-1 text-[#9CA3AF] hover:text-white disabled:opacity-20"
                                title="Move Field Up"
                              >
                                <MoveUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleMoveField(section.id, fIdx, "down");
                                }}
                                disabled={fIdx === (section.fields?.length || 0) - 1}
                                className="p-1 text-[#9CA3AF] hover:text-white disabled:opacity-20"
                                title="Move Field Down"
                              >
                                <MoveDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteField(field.key);
                                }}
                                className="p-1 text-[#9CA3AF] hover:text-rose-400"
                                title="Delete Field"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}

            {/* Add Section Button */}
            <button
              type="button"
              onClick={handleAddSection}
              className="w-full py-4 rounded-2xl border-2 border-dashed border-[rgba(212,175,55,0.3)] hover:border-[#D4AF37] hover:bg-[#0D1829] text-[#D1D5DB] hover:text-[#F0D77A] font-bold text-sm transition flex items-center justify-center gap-2 shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Another Section
            </button>
          </div>
        </main>

        {/* =========================================================================
            PANEL 3 (RIGHT): Field Property Inspector
           ========================================================================= */}
        <aside className="w-84 bg-[#0D1829] border-l border-[rgba(212,175,55,0.25)] flex flex-col shrink-0 overflow-y-auto z-20 text-white">
          {!selectedFieldData ? (
            <div className="h-full flex flex-col items-center justify-center p-6 text-center text-[#9CA3AF]">
              <Sliders className="w-10 h-10 text-[#9CA3AF]/40 mb-2" />
              <div className="text-xs font-bold uppercase tracking-wider text-white">No Field Selected</div>
              <p className="text-[11px] text-[#9CA3AF] mt-1 max-w-[200px]">
                Click on any field on the canvas to configure properties, options, validation, or conditional visibility.
              </p>
            </div>
          ) : (
            <div className="flex flex-col h-full">
              {/* Header */}
              <div className="p-4 border-b border-[rgba(212,175,55,0.2)] flex items-center justify-between sticky top-0 bg-[#0D1829]/95 backdrop-blur-sm z-10">
                <div>
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[#F0D77A]">
                    Field Properties
                  </div>
                  <div className="text-sm font-bold text-white truncate max-w-[180px]">
                    {selectedFieldData.field.label}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedFieldKey(null)}
                  className="p-1 rounded-full text-[#9CA3AF] hover:text-white hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Tabs */}
              <div className="flex border-b border-[rgba(212,175,55,0.2)] text-xs font-semibold px-2">
                <button
                  type="button"
                  onClick={() => setInspectorTab("general")}
                  className={`px-3 py-2.5 border-b-2 transition ${
                    inspectorTab === "general"
                      ? "border-[#D4AF37] text-[#F0D77A]"
                      : "border-transparent text-[#9CA3AF] hover:text-white"
                  }`}
                >
                  General
                </button>

                {["select", "radio", "checkboxes", "multi_select"].includes(selectedFieldData.field.type) && (
                  <button
                    type="button"
                    onClick={() => setInspectorTab("options")}
                    className={`px-3 py-2.5 border-b-2 transition ${
                      inspectorTab === "options"
                        ? "border-[#b88f14] text-[#b88f14]"
                        : "border-transparent text-gray-500 hover:text-gray-700"
                    }`}
                  >
                    Options
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setInspectorTab("validation")}
                  className={`px-3 py-2.5 border-b-2 transition ${
                    inspectorTab === "validation"
                      ? "border-[#b88f14] text-[#b88f14]"
                      : "border-transparent text-gray-500 hover:text-gray-700"
                  }`}
                >
                  Validation
                </button>

                <button
                  type="button"
                  onClick={() => setInspectorTab("conditions")}
                  className={`px-3 py-2.5 border-b-2 transition ${
                    inspectorTab === "conditions"
                      ? "border-[#b88f14] text-[#b88f14]"
                      : "border-transparent text-gray-500 hover:text-gray-700"
                  }`}
                >
                  Conditions
                </button>
              </div>

              {/* Tab Contents */}
              <div className="p-4 space-y-4 flex-1 overflow-y-auto text-xs text-white">
                {/* ─── TAB: General ─────────────────────────────────── */}
                {inspectorTab === "general" && (
                  <div className="space-y-4">
                    <div>
                      <label className="block font-bold text-[#F0D77A] mb-1">Field Label *</label>
                      <input
                        type="text"
                        value={selectedFieldData.field.label}
                        onChange={(e) =>
                          handleUpdateFieldProperty(selectedFieldData.field.key, { label: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[rgba(212,175,55,0.3)] bg-[#07101E] text-white text-xs focus:border-[#D4AF37] outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-[#F0D77A] mb-1">Field Key (Internal ID) *</label>
                      <input
                        type="text"
                        value={selectedFieldData.field.key}
                        onChange={(e) =>
                          handleUpdateFieldProperty(selectedFieldData.field.key, {
                            key: generateFieldKey(e.target.value),
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[rgba(212,175,55,0.3)] bg-[#07101E] text-white text-xs font-mono focus:border-[#D4AF37] outline-none"
                      />
                      <span className="text-[10px] text-[#9CA3AF] mt-0.5 block">
                        Unique key used to store submitted response values.
                      </span>
                    </div>

                    <div>
                      <label className="block font-bold text-[#F0D77A] mb-1">Placeholder Text</label>
                      <input
                        type="text"
                        value={selectedFieldData.field.placeholder || ""}
                        onChange={(e) =>
                          handleUpdateFieldProperty(selectedFieldData.field.key, { placeholder: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[rgba(212,175,55,0.3)] bg-[#07101E] text-white text-xs focus:border-[#D4AF37] outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-[#F0D77A] mb-1">Help / Subtext</label>
                      <input
                        type="text"
                        value={selectedFieldData.field.help_text || ""}
                        onChange={(e) =>
                          handleUpdateFieldProperty(selectedFieldData.field.key, { help_text: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[rgba(212,175,55,0.3)] bg-[#07101E] text-white text-xs focus:border-[#D4AF37] outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-[#F0D77A] mb-1">Field Width / Column Span</label>
                      <select
                        value={selectedFieldData.field.width || "1/2"}
                        onChange={(e) =>
                          handleUpdateFieldProperty(selectedFieldData.field.key, {
                            width: e.target.value as "full" | "1/2" | "1/3" | "2/3",
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[rgba(212,175,55,0.3)] text-xs bg-[#07101E] text-white outline-none cursor-pointer"
                      >
                        <option value="1/2">Half Width (50% / 2 Columns)</option>
                        <option value="full">Full Width (100% / 1 Column)</option>
                        <option value="1/3">One Third (33% / 3 Columns)</option>
                        <option value="2/3">Two Thirds (66%)</option>
                      </select>
                    </div>

                    <div className="pt-2 border-t border-[rgba(212,175,55,0.2)] space-y-2">
                      <label className="flex items-center gap-2 cursor-pointer font-semibold text-white">
                        <input
                          type="checkbox"
                          checked={Boolean(selectedFieldData.field.required)}
                          onChange={(e) =>
                            handleUpdateFieldProperty(selectedFieldData.field.key, { required: e.target.checked })
                          }
                          className="w-4 h-4 rounded text-[#D4AF37] focus:ring-[#D4AF37]"
                        />
                        Required Field
                      </label>

                      <label className="flex items-center gap-2 cursor-pointer font-semibold text-white">
                        <input
                          type="checkbox"
                          checked={Boolean(selectedFieldData.field.read_only)}
                          onChange={(e) =>
                            handleUpdateFieldProperty(selectedFieldData.field.key, { read_only: e.target.checked })
                          }
                          className="w-4 h-4 rounded text-[#D4AF37] focus:ring-[#D4AF37]"
                        />
                        Read-Only Field
                      </label>
                    </div>
                  </div>
                )}

                {/* ─── TAB: Options (For select/radio/checkbox) ──────── */}
                {inspectorTab === "options" && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-[#F0D77A]">Configured Options</label>
                      <button
                        type="button"
                        onClick={() => {
                          const currentOpts = selectedFieldData.field.options || [];
                          const nextNum = currentOpts.length + 1;
                          handleUpdateFieldProperty(selectedFieldData.field.key, {
                            options: [
                              ...currentOpts,
                              { label: `Option ${nextNum}`, value: `opt_${nextNum}` },
                            ],
                          });
                        }}
                        className="text-[11px] font-bold text-[#F0D77A] hover:underline flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add Option
                      </button>
                    </div>

                    <div className="space-y-2">
                      {selectedFieldData.field.options?.map((opt, oIdx) => (
                        <div key={oIdx} className="flex items-center gap-1.5 p-2 bg-[#07101E] rounded-xl border border-[rgba(212,175,55,0.25)]">
                          <input
                            type="text"
                            placeholder="Label"
                            value={opt.label}
                            onChange={(e) => {
                              const opts = [...(selectedFieldData.field.options || [])];
                              opts[oIdx] = { ...opts[oIdx], label: e.target.value };
                              handleUpdateFieldProperty(selectedFieldData.field.key, { options: opts });
                            }}
                            className="w-1/2 px-2 py-1 text-xs bg-[#0A1628] text-white rounded border border-[rgba(212,175,55,0.3)] outline-none"
                          />
                          <input
                            type="text"
                            placeholder="Value"
                            value={opt.value}
                            onChange={(e) => {
                              const opts = [...(selectedFieldData.field.options || [])];
                              opts[oIdx] = { ...opts[oIdx], value: e.target.value };
                              handleUpdateFieldProperty(selectedFieldData.field.key, { options: opts });
                            }}
                            className="w-1/2 px-2 py-1 text-xs bg-[#0A1628] text-white rounded border border-[rgba(212,175,55,0.3)] outline-none font-mono"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const opts = selectedFieldData.field.options?.filter((_, idx) => idx !== oIdx);
                              handleUpdateFieldProperty(selectedFieldData.field.key, { options: opts });
                            }}
                            className="text-[#9CA3AF] hover:text-rose-400 p-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* ─── TAB: Validation ──────────────────────────────── */}
                {inspectorTab === "validation" && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-gray-700 mb-1">Min Length</label>
                        <input
                          type="number"
                          value={selectedFieldData.field.min_length ?? ""}
                          onChange={(e) =>
                            handleUpdateFieldProperty(selectedFieldData.field.key, {
                              min_length: e.target.value ? parseInt(e.target.value, 10) : undefined,
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-gray-700 mb-1">Max Length</label>
                        <input
                          type="number"
                          value={selectedFieldData.field.max_length ?? ""}
                          onChange={(e) =>
                            handleUpdateFieldProperty(selectedFieldData.field.key, {
                              max_length: e.target.value ? parseInt(e.target.value, 10) : undefined,
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-gray-700 mb-1">Regex Pattern</label>
                      <input
                        type="text"
                        placeholder="e.g. ^[0-9]{10}$"
                        value={selectedFieldData.field.pattern || ""}
                        onChange={(e) =>
                          handleUpdateFieldProperty(selectedFieldData.field.key, { pattern: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs font-mono outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-gray-700 mb-1">Custom Error Message</label>
                      <input
                        type="text"
                        placeholder="e.g. Please enter a valid registration ID"
                        value={selectedFieldData.field.custom_error_message || ""}
                        onChange={(e) =>
                          handleUpdateFieldProperty(selectedFieldData.field.key, {
                            custom_error_message: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs outline-none"
                      />
                    </div>
                  </div>
                )}

                {/* ─── TAB: Conditional Logic ───────────────────────── */}
                {inspectorTab === "conditions" && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-gray-700">Visibility Rules</label>
                      <button
                        type="button"
                        onClick={() => {
                          const currentRules = selectedFieldData.field.conditions?.rules || [];
                          const firstOtherField = allFlattenedFields.find(
                            (f) => f.key !== selectedFieldData.field.key
                          );

                          handleUpdateFieldProperty(selectedFieldData.field.key, {
                            conditions: {
                              action: selectedFieldData.field.conditions?.action || "SHOW",
                              logic: selectedFieldData.field.conditions?.logic || "AND",
                              rules: [
                                ...currentRules,
                                {
                                  field: firstOtherField?.key || "",
                                  operator: "equals" as ConditionOperator,
                                  value: "",
                                },
                              ],
                            },
                          });
                        }}
                        className="text-[11px] font-bold text-[#b88f14] hover:underline flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add Rule
                      </button>
                    </div>

                    {selectedFieldData.field.conditions && (
                      <div className="grid grid-cols-2 gap-2 pb-2">
                        <div>
                          <label className="block text-[10px] uppercase font-bold text-[#F0D77A] mb-0.5">
                            Action
                          </label>
                          <select
                            value={selectedFieldData.field.conditions.action || "SHOW"}
                            onChange={(e) =>
                              handleUpdateFieldProperty(selectedFieldData.field.key, {
                                conditions: {
                                  ...selectedFieldData.field.conditions!,
                                  action: e.target.value as "SHOW" | "HIDE",
                                },
                              })
                            }
                            className="w-full px-2 py-1.5 rounded-lg border border-[rgba(212,175,55,0.3)] text-xs bg-[#07101E] text-white"
                          >
                            <option value="SHOW">SHOW field when...</option>
                            <option value="HIDE">HIDE field when...</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[10px] uppercase font-bold text-[#F0D77A] mb-0.5">
                            Logic
                          </label>
                          <select
                            value={selectedFieldData.field.conditions.logic || "AND"}
                            onChange={(e) =>
                              handleUpdateFieldProperty(selectedFieldData.field.key, {
                                conditions: {
                                  ...selectedFieldData.field.conditions!,
                                  logic: e.target.value as "AND" | "OR",
                                },
                              })
                            }
                            className="w-full px-2 py-1.5 rounded-lg border border-[rgba(212,175,55,0.3)] text-xs bg-[#07101E] text-white"
                          >
                            <option value="AND">Match ALL (AND)</option>
                            <option value="OR">Match ANY (OR)</option>
                          </select>
                        </div>
                      </div>
                    )}

                    {/* Rules List */}
                    <div className="space-y-3">
                      {selectedFieldData.field.conditions?.rules?.map((rule, rIdx) => (
                        <div key={rIdx} className="p-3 bg-[#07101E] rounded-xl border border-[rgba(212,175,55,0.25)] space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-[10px] text-[#F0D77A] uppercase">
                              Rule {rIdx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                const nextRules = selectedFieldData.field.conditions?.rules?.filter(
                                  (_, idx) => idx !== rIdx
                                );
                                handleUpdateFieldProperty(selectedFieldData.field.key, {
                                  conditions: {
                                    ...selectedFieldData.field.conditions!,
                                    rules: nextRules || [],
                                  },
                                });
                              }}
                              className="text-[#9CA3AF] hover:text-rose-400"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <select
                            value={rule.field}
                            onChange={(e) => {
                              const rules = [...(selectedFieldData.field.conditions?.rules || [])];
                              rules[rIdx] = { ...rules[rIdx], field: e.target.value };
                              handleUpdateFieldProperty(selectedFieldData.field.key, {
                                conditions: { ...selectedFieldData.field.conditions!, rules },
                              });
                            }}
                            className="w-full px-2 py-1.5 rounded-lg border border-[rgba(212,175,55,0.3)] text-xs bg-[#0A1628] text-white"
                          >
                            <option value="">Select dependent field...</option>
                            {allFlattenedFields
                              .filter((f) => f.key !== selectedFieldData.field.key)
                              .map((f) => (
                                <option key={f.key} value={f.key}>
                                  {f.label} ({f.key})
                                </option>
                              ))}
                          </select>

                          <div className="grid grid-cols-2 gap-2">
                            <select
                              value={rule.operator}
                              onChange={(e) => {
                                const rules = [...(selectedFieldData.field.conditions?.rules || [])];
                                rules[rIdx] = { ...rules[rIdx], operator: e.target.value as ConditionOperator };
                                handleUpdateFieldProperty(selectedFieldData.field.key, {
                                  conditions: { ...selectedFieldData.field.conditions!, rules },
                                });
                              }}
                              className="w-full px-2 py-1.5 rounded-lg border border-[rgba(212,175,55,0.3)] text-xs bg-[#0A1628] text-white"
                            >
                              <option value="equals">Equals</option>
                              <option value="not_equals">Not Equals</option>
                              <option value="contains">Contains</option>
                              <option value="is_empty">Is Empty</option>
                              <option value="is_not_empty">Is Not Empty</option>
                            </select>

                            <input
                              type="text"
                              placeholder="Value"
                              value={
                                typeof rule.value === "boolean"
                                  ? String(rule.value)
                                  : (rule.value ?? "")
                              }
                              onChange={(e) => {
                                const rules = [...(selectedFieldData.field.conditions?.rules || [])];
                                rules[rIdx] = { ...rules[rIdx], value: e.target.value };
                                handleUpdateFieldProperty(selectedFieldData.field.key, {
                                  conditions: { ...selectedFieldData.field.conditions!, rules },
                                });
                              }}
                              className="w-full px-2 py-1.5 rounded-lg border border-[rgba(212,175,55,0.3)] text-xs bg-[#0A1628] text-white"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Live Preview Modal */}
      {isPreviewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-[#0D1829] rounded-3xl max-w-4xl w-full p-6 md:p-10 shadow-2xl border border-[rgba(212,175,55,0.35)] text-white relative my-8">
            <button
              type="button"
              onClick={() => setIsPreviewOpen(false)}
              className="absolute top-6 right-6 text-[#9CA3AF] hover:text-white p-1.5 rounded-full border border-[rgba(212,175,55,0.3)] hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-6 pb-4 border-b border-[rgba(212,175,55,0.2)] flex items-center justify-between">
              <div>
                <span className="bg-[rgba(212,175,55,0.15)] text-[#F0D77A] font-bold text-xs uppercase px-3 py-1 rounded-full border border-[rgba(212,175,55,0.3)]">
                  Interactive Live Preview
                </span>
                <h3 className="text-xl font-bold text-white mt-2">{form?.title}</h3>
              </div>
            </div>

            <div className="max-h-[75vh] overflow-y-auto pr-2">
              <DynamicFormRenderer
                schema={{ sections }}
                cardTitle={form?.title}
                previewMode={true}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

