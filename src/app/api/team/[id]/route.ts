import { hash } from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiGuard } from "@/lib/auth";
import { prisma } from "@/lib/db";

const updateSchema = z.object({
  status: z.enum(["ACTIVE", "SUSPENDED"]).optional(),
  temporaryPassword: z.string().min(12).max(200).optional(),
});

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await apiGuard(["ADMIN"]);
  if ("error" in auth) return auth.error;
  const { id } = await context.params;
  if (id === auth.session.sub) return NextResponse.json({ error: "You cannot suspend or reset your own account here." }, { status: 400 });
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || Object.keys(parsed.data ?? {}).length === 0) return NextResponse.json({ error: "Provide a valid status or temporary password." }, { status: 400 });
  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) return NextResponse.json({ error: "User not found." }, { status: 404 });
  if (target.role !== "EDITOR") return NextResponse.json({ error: "Only Editor accounts can be managed here." }, { status: 403 });
  const data = {
    ...(parsed.data.status ? { status: parsed.data.status } : {}),
    ...(parsed.data.temporaryPassword ? { passwordHash: await hash(parsed.data.temporaryPassword, 12) } : {}),
  };
  const updated = await prisma.user.update({ where: { id }, data, select: { id: true, name: true, email: true, role: true, status: true, lastActiveAt: true, createdAt: true } });
  return NextResponse.json({ user: updated });
}

export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await apiGuard(["ADMIN"]);
  if ("error" in auth) return auth.error;
  const { id } = await context.params;
  if (id === auth.session.sub) return NextResponse.json({ error: "You cannot delete your own account." }, { status: 400 });
  const target = await prisma.user.findUnique({ where: { id }, select: { role: true } });
  if (!target) return NextResponse.json({ error: "User not found." }, { status: 404 });
  if (target.role !== "EDITOR") return NextResponse.json({ error: "Only Editor accounts can be deleted here." }, { status: 403 });
  const deleted = await prisma.user.deleteMany({ where: { id, role: "EDITOR" } });
  if (!deleted.count) return NextResponse.json({ error: "This account could not be deleted. Refresh the team list and try again." }, { status: 409 });
  return NextResponse.json({ success: true });
}