import { NextRequest, NextResponse } from "next/server";
import { hasValidN8nToken } from "@/lib/n8n";
import { prisma } from "@/lib/db";
import { TASK_STAGES, type TaskStage } from "@/lib/types";

export async function POST(request: NextRequest) {
  if (!hasValidN8nToken(request.headers.get("x-n8n-auth-token"))) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const body = await request.json().catch(() => null) as { taskId?: string; stage?: string; thumbnailUrl?: string; youtubeStudioUrl?: string; errorMessage?: string; log?: string } | null;
  if (!body?.taskId || !body.stage || !TASK_STAGES.includes(body.stage as TaskStage)) return NextResponse.json({ error: "A valid taskId and stage are required." }, { status: 400 });
  const task = await prisma.task.findUnique({ where: { taskId: body.taskId } });
  if (!task) return NextResponse.json({ error: "Task not found." }, { status: 404 });
  const logs = JSON.parse(task.logs) as string[];
  if (body.log) logs.push(`${new Date().toISOString()} ${body.log.slice(0, 1000)}`);
  const updated = await prisma.task.update({
    where: { taskId: body.taskId },
    data: {
      stage: body.stage,
      thumbnailUrl: body.thumbnailUrl ?? task.thumbnailUrl,
      youtubeStudioUrl: body.youtubeStudioUrl ?? task.youtubeStudioUrl,
      errorMessage: body.errorMessage ?? (body.stage === "FAILED" ? task.errorMessage : null),
      logs: JSON.stringify(logs.slice(-100)),
    },
  });
  return NextResponse.json({ success: true, taskId: updated.taskId });
}