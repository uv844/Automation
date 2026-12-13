import { NextResponse } from "next/server";
import { getActiveSession } from "@/lib/auth";

export async function GET() {
  const user = await getActiveSession();
  if (!user) return NextResponse.json({ user: null }, { status: 401 });
  return NextResponse.json({ user: { name: user.name, email: user.email, role: user.role } });
}