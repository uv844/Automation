import { NextRequest, NextResponse } from "next/server";
import { apiGuard } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { postToN8n } from "@/lib/n8n";
import { TASK_STAGES, type TaskStage } from "@/lib/types";
import { taskImportSchema } from "@/lib/validators";

export async function GET() {
  const auth = await apiGuard(["ADMIN"]);
  if ("error" in auth) return auth.error;
  const tasks = await prisma.task.findMany({ orderBy: [{ updatedAt: "desc" }], take: 500 });
  return NextResponse.json({ tasks: tasks.map((task) => ({ ...task, stage: TASK_STAGES.includes(task.stage as TaskStage) ? task.stage : "QUEUED", logs: JSON.parse(task.logs) })) });
}

export async function POST(request: NextRequest) {
  const auth = await apiGuard(["ADMIN"]);
  if ("error" in auth) return auth.error;
  const body = await request.json().catch(() => null) as { rows?: unknown[] } | null;
  if (!body || !Array.isArray(body.rows) || body.rows.length === 0 || body.rows.length > 500) {
    return NextResponse.json({ error: "Upload between 1 and 500 validated task rows." }, { status: 400 });
  }
  const parsedRows = body.rows.map((row) => taskImportSchema.safeParse(row));
  const invalidRow = parsedRows.findIndex((result) => !result.success);
  if (invalidRow !== -1) return NextResponse.json({ error: `Task row ${invalidRow + 1} is missing required values or exceeds field limits.` }, { status: 400 });
  const rows = parsedRows.map((result) => result.success ? result.data : null).filter((row): row is NonNullable<typeof row> => row !== null);
  const existingTasks = await prisma.task.findMany({ where: { taskId: { in: rows.map((row) => row.taskId) } }, select: { taskId: true, stage: true } });
  const progressedTasks = existingTasks.filter((task) => !["QUEUED", "FAILED"].includes(task.stage));
  if (progressedTasks.length) {
    return NextResponse.json({ error: `These tasks have already moved through the pipeline: ${progressedTasks.map((task) => task.taskId).join(", ")}.` }, { status: 409 });
  }
  const imported = [];
  for (const row of rows) {
    const task = await prisma.task.upsert({
      where: { taskId: row.taskId },
      update: {
        topicTitle: row.topicTitle,
        facultyName: row.facultyName,
        videoFilePathOrDriveLink: row.videoFilePathOrDriveLink,
        publishDateTime: row.publishDateTime,
        additionalNotes: row.additionalNotes ?? "",
        stage: "QUEUED",
        errorMessage: null,
        logs: JSON.stringify([`Imported by ${auth.session.email}`]),
      },
      create: {
        taskId: row.taskId,
        topicTitle: row.topicTitle,
        facultyName: row.facultyName,
        videoFilePathOrDriveLink: row.videoFilePathOrDriveLink,
        publishDateTime: row.publishDateTime,
        additionalNotes: row.additionalNotes ?? "",
        stage: "QUEUED",
        logs: JSON.stringify([`Imported by ${auth.session.email}`]),
      },
    });
    imported.push(task);
  }
  try {
    await postToN8n("tasks", {
      tasks: imported.map(({ taskId, topicTitle, facultyName, videoFilePathOrDriveLink, publishDateTime, additionalNotes }) => ({
        Task_ID: taskId,
        Topic_Title: topicTitle,
        Faculty_Name: facultyName,
        Video_File_Path_Or_Drive_Link: videoFilePathOrDriveLink,
        Publish_DateTime: publishDateTime,
        Additional_Notes: additionalNotes,
      })),
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to submit tasks to the publishing workflow.", importedCount: imported.length }, { status: 502 });
  }
  return NextResponse.json({ tasks: imported, count: imported.length }, { status: 201 });
}