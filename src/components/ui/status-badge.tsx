import { AlertCircle, CheckCircle2, CircleDashed, Clock3, LoaderCircle } from "lucide-react";
import type { TaskStage } from "@/lib/types";

const statusInfo: Record<TaskStage, { label: string; className: string; icon: typeof CircleDashed }> = {
  QUEUED: { label: "Queued", className: "status-queued", icon: CircleDashed },
  FETCHING_ASSETS: { label: "Fetching assets", className: "status-running", icon: LoaderCircle },
  DRAFTING_BRIEF: { label: "Drafting brief", className: "status-running", icon: LoaderCircle },
  GENERATING_THUMBNAIL: { label: "Generating thumbnail", className: "status-running", icon: LoaderCircle },
  AWAITING_APPROVAL: { label: "Awaiting approval", className: "status-approval", icon: Clock3 },
  REFINING_THUMBNAIL: { label: "Refining thumbnail", className: "status-running", icon: LoaderCircle },
  UPLOADING_TO_YOUTUBE: { label: "Uploading to YouTube", className: "status-running", icon: LoaderCircle },
  SCHEDULED: { label: "Scheduled", className: "status-scheduled", icon: CheckCircle2 },
  FAILED: { label: "Failed", className: "status-failed", icon: AlertCircle },
};

export function StatusBadge({ stage, compact = false }: { stage: TaskStage; compact?: boolean }) {
  const status = statusInfo[stage] ?? statusInfo.QUEUED;
  const Icon = status.icon;
  return (
    <span className={`status-badge ${status.className}`} role="status">
      <Icon aria-hidden="true" size={13} className={status.className === "status-running" ? "animate-spin" : ""} />
      <span>{compact ? status.label : status.label}</span>
    </span>
  );
}