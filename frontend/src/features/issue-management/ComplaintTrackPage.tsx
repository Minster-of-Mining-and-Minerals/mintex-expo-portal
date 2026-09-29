"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Eye, FileText, X, CheckCircle2 } from "lucide-react";
import { getFileUrl, getFileType } from "@/utils/fileUrl";
import { useGetIssueByTicketNumberQuery } from "@/redux/api/issueApi";
import { useRouter } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import type {
  PublicTrackedAttachment,
  PublicTrackedComplaint,
  PublicTrackedComplaintStatus,
} from "@/redux/types/issue";

const formatStatus = (status: PublicTrackedComplaintStatus) => {
  switch (status) {
    case "pending":
      return "Pending";
    case "in_progress":
      return "In Progress";
    case "resolved":
      return "Resolved";
    default:
      return status;
  }
};

const getStatusStyle = (status: PublicTrackedComplaintStatus) => {
  switch (status) {
    case "pending":
      return "bg-yellow-100 text-yellow-800";
    case "in_progress":
      return "bg-cyan-100 text-cyan-800";
    case "resolved":
      return "bg-green-100 text-green-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
};

const shortenFileName = (name: string, maxLength: number = 25) => {
  if (!name) return "Unknown Document";
  if (name.length <= maxLength) return name;
  const extIndex = name.lastIndexOf(".");
  const ext = extIndex !== -1 ? name.substring(extIndex) : "";
  const nameWithoutExt = extIndex !== -1 ? name.substring(0, extIndex) : name;
  const keepLength = maxLength - ext.length - 3;
  if (keepLength <= 0) return `${name.substring(0, maxLength - 3)}...`;
  return `${nameWithoutExt.substring(0, keepLength)}...${ext}`;
};

type ViewerFile = { url: string; name: string; type: string };

interface AttachmentViewerProps {
  isOpen: boolean;
  onClose: () => void;
  selectedFile: ViewerFile | null;
}

const AttachmentViewerModal = ({
  isOpen,
  onClose,
  selectedFile,
}: AttachmentViewerProps) => {
  if (!isOpen || !selectedFile) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 md:p-8">
      <div className="bg-white rounded-lg shadow-2xl w-full h-full max-w-[100vw] flex flex-col overflow-hidden relative">
        <div className="flex items-center justify-between p-4 sm:p-6 border-b shrink-0 bg-white">
          <h2
            className="text-lg font-semibold w-1/2 flex-1 mr-4"
            title={selectedFile.name}
          >
            {shortenFileName(selectedFile.name, 40)}
          </h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="rounded-full h-10 w-10 p-0"
          >
            <span className="sr-only">Close</span>
            <X className="w-8 h-8" />
          </Button>
        </div>
        <div className="flex-1 w-full bg-slate-50 flex items-center justify-center p-2 sm:p-4 overflow-hidden relative min-h-0">
          {selectedFile.url.toLowerCase().match(/\.(jpeg|jpg|gif|png|webp)$/) ||
          selectedFile.type.startsWith("image/") ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={selectedFile.url}
              alt={selectedFile.name}
              className="max-w-full max-h-full object-contain"
            />
          ) : selectedFile.url.toLowerCase().endsWith(".pdf") ||
            selectedFile.type === "application/pdf" ? (
            <iframe
              src={selectedFile.url}
              className="w-full h-full border-0 absolute inset-0"
              title={selectedFile.name}
            />
          ) : (
            <div className="text-center p-8 overflow-y-auto w-full h-full flex flex-col items-center justify-center">
              <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-4 text-sm sm:text-base">
                Preview not available for this file type.
              </p>
              <a href={selectedFile.url} download target="_blank" rel="noreferrer">
                <Button variant="default">Download File Instead</Button>
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

function mapAttachments(attachments: PublicTrackedAttachment[] = []): ViewerFile[] {
  return attachments.map((a) => ({
    url: getFileUrl(a.file_path),
    name: a.file_name,
    uploadedAt: a.created_at,
    type: getFileType(a.file_name),
  }));
}

function FileCard({
  file,
  onClick,
}: {
  file: ViewerFile & { uploadedAt?: string };
  onClick: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className="border rounded-lg p-3 hover:bg-golden-50 flex items-center gap-3 cursor-pointer bg-white transition-colors"
    >
      <FileText className="w-5 h-5 text-golden-500 shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm truncate" title={file.name}>
          {shortenFileName(file.name)}
        </p>
        {file.uploadedAt && (
          <p className="text-xs text-gray-500">
            {new Date(file.uploadedAt).toLocaleDateString()}
          </p>
        )}
      </div>
      <Eye className="w-4 h-4 text-golden-600 shrink-0" />
    </div>
  );
}

export default function ComplaintTrackPage() {
  const [trackingId, setTrackingId] = useState("");
  const [selectedFile, setSelectedFile] = useState<ViewerFile | null>(null);
  const [isViewerOpen, setIsViewerOpen] = useState(false);

  const router = useRouter();
  const searchParams = useSearchParams();
  const ticketNumber = searchParams.get("ticketNumber")?.trim() || "";

  useEffect(() => {
    if (ticketNumber) {
      setTrackingId(ticketNumber);
    }
  }, [ticketNumber]);

  const { data: complaint, isLoading, error } = useGetIssueByTicketNumberQuery(
    ticketNumber,
    { skip: !ticketNumber }
  );

  const handleTrack = () => {
    const code = trackingId.trim();
    if (!code) return;
    router.push(`/track-complaint?ticketNumber=${encodeURIComponent(code)}`);
  };

  const openFile = (file: ViewerFile) => {
    setSelectedFile(file);
    setIsViewerOpen(true);
  };

  const complaintWithHandlers = complaint ? (
    <ComplaintDetailsPanel complaint={complaint} onOpenFile={openFile} />
  ) : null;

  return (
    <main className="min-h-screen px-6 lg:px-20 pt-28 pb-16 bg-slate-50">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Track Your Complaint</h1>
        <p className="text-slate-600 mt-2">
          Enter your ticket number (e.g. ALDAB-2026-A8F3K9) to view status and resolution details.
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        <div className="w-full lg:w-96 shrink-0 h-fit bg-white rounded-xl shadow-sm border p-6">
          <label className="text-sm font-semibold text-slate-700">Ticket number</label>
          <Input
            value={trackingId}
            onChange={(e) => setTrackingId(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === "Enter" && handleTrack()}
            placeholder="ALDAB-2026-A8F3K9"
            className="mt-2 h-11 border-slate-200 font-mono uppercase"
          />
          <Button
            onClick={handleTrack}
            disabled={isLoading || !trackingId.trim()}
            className="mt-4 w-full bg-golden-600 hover:bg-golden-700 text-white h-11"
          >
            {isLoading ? "Checking…" : "Track complaint"}
          </Button>
        </div>

        {isLoading ? (
          <ComplaintSkeleton />
        ) : complaintWithHandlers ? (
          complaintWithHandlers
        ) : ticketNumber ? (
          <div className="flex-1 bg-white border border-red-100 rounded-xl p-12 text-center shadow-sm">
            <X className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-slate-900">Complaint not found</h3>
            <p className="text-slate-500 mt-2">
              {(error as { data?: { message?: string } })?.data?.message ||
                `No complaint found for ticket "${ticketNumber}". Please check the number and try again.`}
            </p>
          </div>
        ) : (
          <div className="flex-1 bg-golden-50/50 border border-dashed border-golden-200 rounded-xl p-12 text-center">
            <FileText className="w-12 h-12 text-golden-400 mx-auto mb-4 opacity-50" />
            <h3 className="text-lg font-semibold text-golden-900">Start tracking</h3>
            <p className="text-golden-700/60 mt-1">
              Enter your ticket number on the left to see complaint details.
            </p>
          </div>
        )}
      </div>

      <AttachmentViewerModal
        isOpen={isViewerOpen}
        onClose={() => setIsViewerOpen(false)}
        selectedFile={selectedFile}
      />
    </main>
  );
}

/** Wraps details with file open handlers */
function ComplaintDetailsPanel({
  complaint,
  onOpenFile,
}: {
  complaint: PublicTrackedComplaint;
  onOpenFile: (file: ViewerFile) => void;
}) {
  return (
    <div className="flex-1 space-y-6">
      <div className="bg-white border rounded-xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Complaint Details</h2>
            <p className="text-slate-500 font-medium font-mono">{complaint.ticket_number}</p>
          </div>
          <span
            className={`px-4 py-1.5 rounded-full text-sm font-bold shadow-sm w-fit ${getStatusStyle(
              complaint.status
            )}`}
          >
            {formatStatus(complaint.status)}
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 py-6 border-y border-slate-100 mb-6">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
              Sector
            </p>
            <p className="text-slate-700 font-medium">
              {complaint.assigned_sector?.name || "—"}
            </p>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
              Department
            </p>
            <p className="text-slate-700 font-medium">
              {complaint.assigned_department?.name || "—"}
            </p>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
              Category
            </p>
            <p className="text-slate-700 font-medium">{complaint.category?.name || "—"}</p>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
              Submitted
            </p>
            <p className="text-slate-700 font-medium">
              {new Date(complaint.created_at).toLocaleString()}
            </p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-slate-50 border border-slate-100 p-5 rounded-xl">
              <h4 className="text-sm font-bold text-slate-900 mb-2">Customer</h4>
              <p className="text-slate-700 font-medium">{complaint.customer_full_name}</p>
              <p className="text-slate-600 text-sm mt-1">{complaint.customer_phone_number}</p>
            </div>
            {complaint.priority && (
              <div className="bg-slate-50 border border-slate-100 p-5 rounded-xl">
                <h4 className="text-sm font-bold text-slate-900 mb-2">Priority</h4>
                <span
                  className="inline-flex px-3 py-1 rounded-full text-sm font-semibold border"
                  style={{
                    borderColor: complaint.priority.color,
                    color: complaint.priority.color,
                  }}
                >
                  {complaint.priority.name}
                </span>
              </div>
            )}
          </div>

          <div className="bg-slate-50 border border-slate-100 p-5 rounded-xl">
            <h4 className="text-sm font-bold text-slate-900 mb-2">Reason</h4>
            <p className="text-slate-600 text-sm leading-relaxed whitespace-pre-line">
              {complaint.reason}
            </p>
          </div>

          {(complaint.attachments?.length ?? 0) > 0 && (
            <div>
              <h4 className="text-sm font-bold text-slate-900 mb-3">Submission attachments</h4>
              <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
                {mapAttachments(complaint.attachments).map((file, i) => (
                  <FileCard key={i} file={file} onClick={() => onOpenFile(file)} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {(complaint.resolutions?.length ?? 0) > 0 && (
        <div className="bg-white border border-green-100 rounded-xl overflow-hidden shadow-sm">
          <div className="bg-green-50/50 px-6 py-4 border-b border-green-100 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-green-600" />
            <h3 className="text-lg font-bold text-green-900">Resolution details</h3>
          </div>
          <div className="p-6 space-y-6">
            {complaint.resolutions!.map((res, idx) => (
              <div
                key={res.resolution_id}
                className={idx > 0 ? "pt-6 border-t border-slate-100" : ""}
              >
                <div className="flex flex-col sm:flex-row sm:justify-between gap-4 mb-4">
                  <div className="bg-slate-50 border px-4 py-3 rounded-xl flex-1">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                      Action taken
                    </h4>
                    <p className="text-slate-700 text-sm leading-relaxed whitespace-pre-line">
                      {res.summary}
                    </p>
                    {res.note && (
                      <p className="text-slate-500 text-xs mt-2 whitespace-pre-line">
                        Note: {res.note}
                      </p>
                    )}
                  </div>
                  <div className="sm:text-right shrink-0">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                      Resolved at
                    </p>
                    <p className="text-slate-700 text-sm font-medium">
                      {new Date(res.resolved_at).toLocaleString()}
                    </p>
                  </div>
                </div>
                {res.resolver?.full_name && (
                  <p className="text-sm text-slate-600 mb-3">
                    Resolved by{" "}
                    <span className="font-semibold">{res.resolver.full_name}</span>
                  </p>
                )}
                {(res.attachments?.length ?? 0) > 0 && (
                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                      Resolution attachments
                    </h4>
                    <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
                      {mapAttachments(res.attachments).map((file, i) => (
                        <FileCard
                          key={i}
                          file={file}
                          onClick={() => onOpenFile(file)}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ComplaintSkeleton() {
  return (
    <div className="flex-1 space-y-6">
      <div className="bg-white border rounded-xl p-6 shadow-sm animate-pulse">
        <div className="h-8 w-48 bg-slate-100 rounded mb-6" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 py-6 border-y border-slate-50 mb-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="h-3 w-16 bg-slate-50 rounded" />
              <div className="h-4 w-full bg-slate-50 rounded" />
            </div>
          ))}
        </div>
        <div className="h-32 bg-slate-50 rounded-xl" />
      </div>
    </div>
  );
}
