import { compare } from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSessionToken, sessionCookieOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

const loginSchema = z.object({ email: z.string().email().transform((value) => value.trim().toLowerCase()), password: z.string().min(1).max(200) });

export async function POST(request: NextRequest) {
  const parsed = loginSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid email and password." }, { status: 400 });
  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (!user || user.status !== "ACTIVE" || !(await compare(parsed.data.password, user.passwordHash))) {
    return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
  }
  const role = user.role === "ADMIN" ? "ADMIN" : user.role === "EDITOR" ? "EDITOR" : null;
  if (!role) return NextResponse.json({ error: "This account has an unsupported role." }, { status: 403 });
  const token = await createSessionToken({ sub: user.id, name: user.name, email: user.email, role });
  await prisma.user.update({ where: { id: user.id }, data: { lastActiveAt: new Date() } });
  const response = NextResponse.json({ user: { name: user.name, email: user.email, role } });
  response.cookies.set("studio_session", token, sessionCookieOptions());
  return response;
}