import "server-only";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { prisma } from "@/lib/db";
import type { UserRole } from "@/lib/types";

export const SESSION_COOKIE = "studio_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12;

export interface SessionPayload extends JWTPayload {
  sub: string;
  name: string;
  email: string;
  role: UserRole;
}

function signingKey() {
  const secret = process.env.JWT_SECRET;
  if (!secret && process.env.NODE_ENV === "production") throw new Error("JWT_SECRET is required in production.");
  return new TextEncoder().encode(secret || "local-development-only-secret-change-before-deploy");
}

export async function createSessionToken(payload: SessionPayload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(signingKey());
}

export async function getSession(): Promise<SessionPayload | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, signingKey());
    if (typeof payload.sub !== "string" || typeof payload.name !== "string" || typeof payload.email !== "string") return null;
    if (payload.role !== "ADMIN" && payload.role !== "EDITOR") return null;
    return { sub: payload.sub, name: payload.name, email: payload.email, role: payload.role };
  } catch {
    return null;
  }
}

export async function getActiveSession() {
  const session = await getSession();
  if (!session) return null;
  const user = await prisma.user.findUnique({ where: { id: session.sub } });
  if (!user || user.status !== "ACTIVE") return null;
  return { ...session, role: user.role as UserRole, name: user.name, email: user.email };
}

export async function apiGuard(roles: UserRole[] = []) {
  const session = await getActiveSession();
  if (!session) return { error: NextResponse.json({ error: "Authentication required." }, { status: 401 }) } as const;
  if (roles.length > 0 && !roles.includes(session.role)) {
    return { error: NextResponse.json({ error: "You do not have access to this resource." }, { status: 403 }) } as const;
  }
  return { session } as const;
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}