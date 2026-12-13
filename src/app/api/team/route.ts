import { hash } from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiGuard } from "@/lib/auth";
import { prisma } from "@/lib/db";

const createUserSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
  password: z.string().min(12).max(200),
});

export async function GET() {
  const auth = await apiGuard(["ADMIN"]);
  if ("error" in auth) return auth.error;
  const users = await prisma.user.findMany({ orderBy: [{ createdAt: "desc" }], select: { id: true, name: true, email: true, role: true, status: true, lastActiveAt: true, createdAt: true } });
  return NextResponse.json({ users });
}

export async function POST(request: NextRequest) {
  const auth = await apiGuard(["ADMIN"]);
  if ("error" in auth) return auth.error;
  const parsed = createUserSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid name, email, and temporary password (12 characters minimum)." }, { status: 400 });
  const existing = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (existing) return NextResponse.json({ error: "An account with that email already exists." }, { status: 409 });
  const user = await prisma.user.create({ data: { name: parsed.data.name, email: parsed.data.email, passwordHash: await hash(parsed.data.password, 12), role: "EDITOR", status: "ACTIVE" }, select: { id: true, name: true, email: true, role: true, status: true, lastActiveAt: true, createdAt: true } });
  return NextResponse.json({ user }, { status: 201 });
}