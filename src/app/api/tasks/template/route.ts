import { NextResponse } from "next/server";
import { apiGuard } from "@/lib/auth";

export async function GET() {
  const auth = await apiGuard(["ADMIN"]);
  if ("error" in auth) return auth.error;
  const csv = "Task_ID,Topic_Title,Faculty_Name,Video_File_Path_Or_Drive_Link,Publish_DateTime,Additional_Notes\n";
  return new NextResponse(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": "attachment; filename=studio-task-template.csv" } });
}