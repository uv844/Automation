import { NextRequest, NextResponse } from "next/server";
import { apiGuard } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { channelSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  const auth = await apiGuard(["ADMIN"]);
  if ("error" in auth) return auth.error;
  const parsed = channelSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Channel name, channel ID, and account reference are required." }, { status: 400 });
  const channel = await prisma.channel.create({
    data: {
      name: parsed.data.name,
      channelId: parsed.data.channelId,
      n8nCredentialId: parsed.data.credentialReference,
      isActive: false,
    },
  });
  const { n8nCredentialId, ...publicChannel } = channel;
  return NextResponse.json({ channel: { ...publicChannel, credentialReference: n8nCredentialId } }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const auth = await apiGuard(["ADMIN"]);
  if ("error" in auth) return auth.error;
  const body = await request.json().catch(() => null) as { id?: string; active?: boolean } | null;
  if (!body?.id || typeof body.active !== "boolean") return NextResponse.json({ error: "A channel ID and active flag are required." }, { status: 400 });
  const channel = await prisma.channel.findUnique({ where: { id: body.id } });
  if (!channel) return NextResponse.json({ error: "Channel not found." }, { status: 404 });
  if (body.active) await prisma.channel.updateMany({ data: { isActive: false } });
  const updated = await prisma.channel.update({ where: { id: body.id }, data: { isActive: body.active } });
  const { n8nCredentialId, ...publicChannel } = updated;
  return NextResponse.json({ channel: { ...publicChannel, credentialReference: n8nCredentialId } });
}