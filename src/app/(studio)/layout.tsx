import { redirect } from "next/navigation";
import { getActiveSession } from "@/lib/auth";
import { StudioShell } from "@/components/studio-shell";

export default async function StudioLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const session = await getActiveSession();
  if (!session) redirect("/login");
  return <StudioShell user={session}>{children}</StudioShell>;
}