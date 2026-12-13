import { NextResponse } from "next/server";
import { apiGuard } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const auth = await apiGuard(["ADMIN", "EDITOR"]);
  if ("error" in auth) return auth.error;
  const tasks = await prisma.task.findMany({
    where: { stage: { in: ["AWAITING_APPROVAL", "REFINING_THUMBNAIL"] } },
    orderBy: [{ updatedAt: "asc" }],
    take: 200,
  });
  return NextResponse.json({ tasks: tasks.map((task) => ({ ...task, logs: undefined })) });
}