import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const cookieName = "studio_session";

async function readRole(request: NextRequest) {
  const token = request.cookies.get(cookieName)?.value;
  if (!token) return null;
  const secret = process.env.JWT_SECRET || "local-development-only-secret-change-before-deploy";
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret));
    return payload.role === "ADMIN" || payload.role === "EDITOR" ? payload.role : null;
  } catch {
    return null;
  }
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const role = await readRole(request);
  if (!role) return NextResponse.redirect(new URL("/login", request.url));
  if (role === "EDITOR" && pathname !== "/approvals") return NextResponse.redirect(new URL("/approvals", request.url));
  if (role === "ADMIN" && pathname === "/approvals") return NextResponse.next();
  return NextResponse.next();
}

export const config = { matcher: ["/dashboard/:path*", "/approvals/:path*", "/settings/:path*", "/team/:path*"] };