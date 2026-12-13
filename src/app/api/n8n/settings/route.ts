import { NextRequest, NextResponse } from "next/server";
import { hasValidN8nToken } from "@/lib/n8n";
import { prisma } from "@/lib/db";

export async function GET(request: NextRequest) {
  if (!hasValidN8nToken(request.headers.get("x-n8n-auth-token"))) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const [settings, channel] = await Promise.all([
    prisma.studioSettings.findUnique({ where: { id: "studio" } }),
    prisma.channel.findFirst({ where: { isActive: true } }),
  ]);
  return NextResponse.json({
    facultyPhotosFolderId: settings?.facultyPhotosFolderId ?? "",
    temporaryDraftsFolderId: settings?.temporaryDraftsFolderId ?? "",
    defaultVideoSourceFolderId: settings?.defaultVideoSourceFolderId ?? "",
    approverNotificationEmail: settings?.approverNotificationEmail ?? "",
    activeChannel: channel ? { name: channel.name, channelId: channel.channelId, n8nCredentialId: channel.n8nCredentialId } : null,
  });
}