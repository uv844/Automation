import { z } from "zod";

export const taskImportSchema = z.object({
  taskId: z.string().trim().min(1).max(120),
  topicTitle: z.string().trim().min(1).max(500),
  facultyName: z.string().trim().min(1).max(240),
  videoFilePathOrDriveLink: z.string().trim().min(1).max(2000),
  publishDateTime: z.string().trim().min(1).max(100),
  additionalNotes: z.string().trim().max(4000).default(""),
});

export const approvalSchema = z.object({
  action: z.enum(["approve", "revise"]),
  feedback: z.string().trim().max(4000).optional().default(""),
});

export const channelSchema = z.object({
  name: z.string().trim().min(1).max(120),
  channelId: z.string().trim().min(1).max(200),
  credentialReference: z.string().trim().min(1).max(200),
});

export function parseDriveFolderId(value: string) {
  const input = value.trim();
  if (!input) return "";
  let candidate = input;
  if (/^https?:\/\//i.test(input)) {
    try {
      const url = new URL(input);
      if (url.hostname.toLowerCase() !== "drive.google.com") return null;
      const folderMatch = url.pathname.match(/\/folders\/([A-Za-z0-9_-]+)/);
      candidate = folderMatch?.[1] ?? url.searchParams.get("id") ?? "";
    } catch {
      return null;
    }
  }
  return /^[A-Za-z0-9_-]{10,200}$/.test(candidate) ? candidate : null;
}