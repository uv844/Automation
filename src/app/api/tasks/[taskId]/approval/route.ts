import { NextRequest, NextResponse } from "next/server";
import { apiGuard } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { postToN8n } from "@/lib/n8n";
import { approvalSchema } from "@/lib/validators";

export async function POST(request: NextRequest, context: { params: Promise<{ taskId: string }> }) {
  const auth = await apiGuard(["ADMIN", "EDITOR"]);
  if ("error" in auth) return auth.error;
  const { taskId } = await context.params;
  const parsed = approvalSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Choose approve or revise and provide valid feedback." }, { status: 400 });
  const task = await prisma.task.findUnique({ where: { taskId } });
  if (!task) return NextResponse.json({ error: "Task not found." }, { status: 404 });
  if (task.stage !== "AWAITING_APPROVAL") return NextResponse.json({ error: "This draft is no longer awaiting review." }, { status: 409 });
  if (parsed.data.action === "revise" && !parsed.data.feedback.trim()) return NextResponse.json({ error: "Add feedback before requesting a revision." }, { status: 400 });

  const previous = { stage: task.stage, revisionRound: task.revisionRound };
  const nextStage = parsed.data.action === "approve" ? "UPLOADING_TO_YOUTUBE" : "REFINING_THUMBNAIL";
  await prisma.task.update({ where: { taskId }, data: { stage: nextStage, revisionRound: parsed.data.action === "revise" ? task.revisionRound + 1 : task.revisionRound } });
  try {
    await postToN8n("approval", {
      taskId,
      action: parsed.data.action,
      feedback: parsed.data.feedback,
      revisionRound: task.revisionRound,
      reviewedBy: auth.session.email,
    });
    return NextResponse.json({ success: true, stage: nextStage });
  } catch (error) {
    await prisma.task.update({ where: { taskId }, data: previous });
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to contact the publishing workflow." }, { status: 502 });
  }
}