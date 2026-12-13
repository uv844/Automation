export const TASK_STAGES = [
  "QUEUED",
  "FETCHING_ASSETS",
  "DRAFTING_BRIEF",
  "GENERATING_THUMBNAIL",
  "AWAITING_APPROVAL",
  "REFINING_THUMBNAIL",
  "UPLOADING_TO_YOUTUBE",
  "SCHEDULED",
  "FAILED",
] as const;

export type TaskStage = (typeof TASK_STAGES)[number];
export type UserRole = "ADMIN" | "EDITOR";

export interface StudioTask {
  id: string;
  taskId: string;
  topicTitle: string;
  facultyName: string;
  videoFilePathOrDriveLink: string;
  publishDateTime: string;
  additionalNotes: string;
  stage: TaskStage;
  thumbnailUrl: string | null;
  youtubeStudioUrl: string | null;
  revisionRound: number;
  errorMessage: string | null;
  logs: string[];
  createdAt: string;
  updatedAt: string;
}