import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiGuard } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { parseDriveFolderId } from "@/lib/validators";

const settingsSchema = z.object({
  facultyPhotosFolder: z.string().max(500),
  temporaryDraftsFolder: z.string().max(500),
  defaultVideoSourceFolder: z.string().max(500),
  approverNotificationEmail: z.union([z.literal(""), z.string().email()]),
});

export async function GET() {
  const auth = await apiGuard(["ADMIN"]);
  if ("error" in auth) return auth.error;
  const [settings, channels] = await Promise.all([
    prisma.studioSettings.findUnique({ where: { id: "studio" } }),
    prisma.channel.findMany({ orderBy: [{ isActive: "desc" }, { name: "asc" }] }),
  ]);
  return NextResponse.json({
    settings,
    channels: channels.map(({ n8nCredentialId, ...channel }) => ({ ...channel, credentialReference: n8nCredentialId })),
  });
}

export async function PUT(request: NextRequest) {
  const auth = await apiGuard(["ADMIN"]);
  if ("error" in auth) return auth.error;
  const parsed = settingsSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Check the settings fields and email address." }, { status: 400 });
  const facultyPhotosFolderId = parseDriveFolderId(parsed.data.facultyPhotosFolder);
  const temporaryDraftsFolderId = parseDriveFolderId(parsed.data.temporaryDraftsFolder);
  const defaultVideoSourceFolderId = parseDriveFolderId(parsed.data.defaultVideoSourceFolder);
  if ([facultyPhotosFolderId, temporaryDraftsFolderId, defaultVideoSourceFolderId].includes(null)) {
    return NextResponse.json({ error: "Enter a valid Google Drive folder URL or folder ID (at least 10 characters)." }, { status: 400 });
  }
  const settings = await prisma.studioSettings.upsert({
    where: { id: "studio" },
    update: { facultyPhotosFolderId: facultyPhotosFolderId!, temporaryDraftsFolderId: temporaryDraftsFolderId!, defaultVideoSourceFolderId: defaultVideoSourceFolderId!, approverNotificationEmail: parsed.data.approverNotificationEmail },
    create: { id: "studio", facultyPhotosFolderId: facultyPhotosFolderId!, temporaryDraftsFolderId: temporaryDraftsFolderId!, defaultVideoSourceFolderId: defaultVideoSourceFolderId!, approverNotificationEmail: parsed.data.approverNotificationEmail },
  });
  return NextResponse.json({ settings });
}