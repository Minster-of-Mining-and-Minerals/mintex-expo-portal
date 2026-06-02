"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FileUploadField } from "@/components/common/FileUploadField";
import { useCreateIssueMutation } from "@/redux/api/issueApi";
import { useCreateGroupComplaintMutation } from "@/redux/api/groupComplaintApi";
import { useGetPrioritiesQuery } from "@/redux/api/issuePriorityApi";
import { useGetIssueCategoriesQuery } from "@/redux/api/issueCategoryApi";
import { useGetActiveReportingGuidelinesQuery } from "@/redux/api/issueReportingGuidelineApi";
import { useGetProfileQuery } from "@/redux/api/userApi";
import { GuidelinesCard } from "./components/GuidelinesCard";
import type { GuidelineSection } from "@/redux/types/issueReportingGuideline";

const FALLBACK_GUIDELINES: GuidelineSection[] = [
  {
    section: "Complaint reporting guidelines",
    intro: "Follow these points to help us resolve the complaint faster.",
    items: [
      { text: "Enter the customer’s full name and phone number accurately." },
      { text: "Choose the complaint category that best matches the request." },
      { text: "Explain the reason clearly — what happened and what is needed." },
      {
        text: "Select priority only when it materially affects handling time.",
        sub: [
          "Critical — System down or major blocker.",
          "High — Major functionality broken.",
          "Medium — Partial impact on operations.",
          "Low — Minor or cosmetic complaint.",
        ],
      },
      { text: "Attach at least one supporting file (screenshot, document, or log)." },
    ],
  },
];

interface IssueCreationFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
  showGuidelines?: boolean;
  className?: string;
  /** When true, submits to the isolated group-complaint API. */
  isGroupComplaint?: boolean;
}

export function IssueCreationForm({
  onSuccess,
  onCancel,
  showGuidelines = true,
  className = "",
  isGroupComplaint = false,
}: IssueCreationFormProps) {
  const [customerFullName, setCustomerFullName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [issueCategoryId, setIssueCategoryId] = useState("");
  const [reason, setReason] = useState("");
  const [priorityId, setPriorityId] = useState("");
  const [attachmentIds, setAttachmentIds] = useState<string[]>([]);
  const [showPriorityConfirm, setShowPriorityConfirm] = useState(false);
  const [tempPriorityId, setTempPriorityId] = useState("");

  const { data: priorities = [] } = useGetPrioritiesQuery(
    { is_active: true },
    { skip: isGroupComplaint }
  );
  const { data: categories = [] } = useGetIssueCategoriesQuery({ is_active: true });
  const { data: profile } = useGetProfileQuery();
  const {
    data: activeGuidelines,
    isLoading: guidelinesLoading,
  } = useGetActiveReportingGuidelinesQuery(undefined, { skip: !showGuidelines });
  const [createIssue, { isLoading: creatingStandard }] = useCreateIssueMutation();
  const [createGroupComplaint, { isLoading: creatingGroup }] =
    useCreateGroupComplaintMutation();
  const isLoading = isGroupComplaint ? creatingGroup : creatingStandard;

  const displayGuidelines = useMemo(() => {
    const source = activeGuidelines?.length ? activeGuidelines : FALLBACK_GUIDELINES;
    if (!isGroupComplaint) return source;
    return source.map((section) => ({
      ...section,
      items: section.items.filter(
        (item) =>
          !item.text.toLowerCase().includes("priority") &&
          !item.text.toLowerCase().includes("handling time")
      ),
    }));
  }, [activeGuidelines, isGroupComplaint]);

  const canRaise =
    Boolean(profile?.structure_id) && Boolean(profile?.department_id);

  const selectedPriority = priorities.find((p) => p.priority_id === tempPriorityId);

  const reset = () => {
    setCustomerFullName("");
    setCustomerPhone("");
    setIssueCategoryId("");
    setReason("");
    setPriorityId("");
    setAttachmentIds([]);
  };

  const submit = async () => {
    if (
      !customerFullName.trim() ||
      !customerPhone.trim() ||
      !issueCategoryId ||
      !reason.trim()
    ) {
      toast.error("Please fill all required fields");
      return;
    }
    if (!attachmentIds.length) {
      toast.error("At least one attachment is required");
      return;
    }
    try {
      const payload = {
        customer_full_name: customerFullName.trim(),
        customer_phone_number: customerPhone.trim(),
        issue_category_id: issueCategoryId,
        reason: reason.trim(),
        attachment_ids: attachmentIds,
        ...(!isGroupComplaint && priorityId
          ? { priority_id: priorityId }
          : {}),
      };
      if (isGroupComplaint) {
        await createGroupComplaint(payload).unwrap();
      } else {
        await createIssue(payload).unwrap();
      }
      toast.success(
        isGroupComplaint ? "Group complaint created" : "Complaint created"
      );
      reset();
      onSuccess?.();
    } catch (e: unknown) {
      toast.error(
        (e as { data?: { message?: string } })?.data?.message ||
        "Failed to create complaint"
      );
    }
  };

  const formBody = (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white p-6 rounded-xl shadow-lg border border-gray-200"
    >
      {!canRaise && (
        <p className="md:col-span-2 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          {!profile?.structure_id
            ? "You must belong to a structure before raising a complaint."
            : "You must be assigned to a department before raising a complaint."}
        </p>
      )}
      {canRaise && profile?.department?.name && (
        <p className="md:col-span-2 text-sm text-muted-foreground">
          This complaint will be submitted from{" "}
          <span className="font-medium text-foreground">
            {profile.department.name}
          </span>
          {profile.structure?.name ? ` (${profile.structure.name})` : ""}.
          Your name and role are recorded automatically when you submit.
        </p>
      )}
      <div className="flex flex-col gap-2">
        <Label className="text-sm font-medium text-[#094C81]">
          Complaint category <span className="text-red-500">*</span>
        </Label>
        <Select
          value={issueCategoryId}
          onValueChange={setIssueCategoryId}
          disabled={!canRaise || !categories.length}
        >
          <SelectTrigger className="border-gray-300 bg-white">
            <SelectValue
              placeholder={
                categories.length
                  ? "Select category"
                  : "No categories configured"
              }
            />
          </SelectTrigger>
          <SelectContent>
            {categories.map((c) => (
              <SelectItem key={c.issue_category_id} value={c.issue_category_id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {!isGroupComplaint && (
        <div className="flex flex-col gap-2">
          <Label className="text-sm font-medium text-[#094C81]">Priority</Label>
          <Select
            value={priorityId}
            onValueChange={(value) => {
              const p = priorities.find((x) => x.priority_id === value);
              if (
                p?.code === "CRITICAL" ||
                p?.name?.toLowerCase().includes("critical")
              ) {
                setTempPriorityId(value);
                setShowPriorityConfirm(true);
              } else {
                setPriorityId(value);
              }
            }}
            disabled={!canRaise}
          >
            <SelectTrigger className="border-gray-300 bg-white">
              <SelectValue placeholder="Select priority (optional)" />
            </SelectTrigger>
            <SelectContent>
              {priorities.map((p) => (
                <SelectItem key={p.priority_id} value={p.priority_id}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <Label className="text-sm font-medium text-[#094C81]">
          Customer full name <span className="text-red-500">*</span>
        </Label>
        <Input
          value={customerFullName}
          onChange={(e) => setCustomerFullName(e.target.value)}
          className="border-gray-300 text-[#094C81]"
          disabled={!canRaise}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label className="text-sm font-medium text-[#094C81]">
          Customer phone number <span className="text-red-500">*</span>
        </Label>
        <Input
          value={customerPhone}
          onChange={(e) => setCustomerPhone(e.target.value)}
          className="border-gray-300 text-[#094C81]"
          disabled={!canRaise}
          placeholder="+251…"
        />
      </div>



      <div className="flex flex-col gap-2 md:col-span-2">
        <Label className="text-sm font-medium text-[#094C81]">
          Reason <span className="text-red-500">*</span>
        </Label>
        <Textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={4}
          className="border-gray-300"
          disabled={!canRaise}
          placeholder="Describe the complaint and what support is needed"
        />
      </div>

      <div className="md:col-span-2">
        <FileUploadField
          id="create-issue-attachments"
          label="Attachment(s)"
          value={attachmentIds}
          onChange={setAttachmentIds}
          accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.csv,video/*,audio/*"
          multiple
          required
          labelClass="text-sm font-medium text-[#094C81]"
        />
      </div>

      <div className="md:col-span-2 flex justify-end gap-3">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="px-6 py-2 min-w-[120px] rounded border border-gray-300 text-gray-700 hover:bg-gray-50 transition disabled:opacity-70"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={isLoading || !canRaise || !categories.length}
          className="px-6 py-2 min-w-[150px] rounded text-white bg-[#094C81] hover:bg-[#07385f] transition disabled:opacity-70 disabled:cursor-not-allowed"
        >
          {isLoading ? "Submitting…" : "Submit complaint"}
        </button>
      </div>
    </form>
  );

  return (
    <div className={className}>
      {showGuidelines ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">{formBody}</div>
          <GuidelinesCard
            guidelines={displayGuidelines}
            isLoading={guidelinesLoading}
          />
        </div>
      ) : (
        formBody
      )}

      {!isGroupComplaint && showPriorityConfirm && selectedPriority && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-2xl shadow-2xl max-w-md w-full border border-gray-200">
            <h3 className="text-xl font-semibold text-[#094C81] mb-4">
              Confirm priority selection
            </h3>
            <p className="text-base text-gray-900">
              Are you sure this complaint is{" "}
              <span className="font-bold text-red-600">{selectedPriority.name}</span>?
            </p>
            {selectedPriority.description && (
              <p className="text-sm text-muted-foreground mt-2 mb-6">
                {selectedPriority.description}
              </p>
            )}
            <div className="flex justify-end gap-3 mt-4">
              <button
                type="button"
                onClick={() => {
                  setShowPriorityConfirm(false);
                  setTempPriorityId("");
                }}
                className="px-4 py-2 rounded-lg border border-gray-300 bg-gray-100 hover:bg-gray-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setPriorityId(selectedPriority.priority_id);
                  setShowPriorityConfirm(false);
                  setTempPriorityId("");
                }}
                className="px-4 py-2 rounded-lg bg-[#094C81] text-white hover:bg-[#07385f]"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
