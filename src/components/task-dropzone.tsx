"use client";

import { ChangeEvent, DragEvent, useRef, useState } from "react";
import { FileDown, FileSpreadsheet, LoaderCircle, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import * as XLSX from "xlsx";
import { Button } from "@/components/ui/button";

const columns = [
  "Task_ID",
  "Topic_Title",
  "Faculty_Name",
  "Video_File_Path_Or_Drive_Link",
  "Publish_DateTime",
  "Additional_Notes",
] as const;

type TaskRow = { taskId: string; topicTitle: string; facultyName: string; videoFilePathOrDriveLink: string; publishDateTime: string; additionalNotes: string };

export function TaskDropzone({ onImported }: { onImported: () => void }) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fileName, setFileName] = useState("");

  async function importFile(file?: File) {
    if (!file) return;
    if (!/\.(xlsx|csv)$/i.test(file.name)) {
      toast.error("Choose an .xlsx or .csv task sheet.");
      return;
    }
    setBusy(true);
    setFileName(file.name);
    try {
      const workbook = XLSX.read(await file.arrayBuffer(), { cellDates: true });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      if (!sheet) throw new Error("The workbook has no readable sheet.");
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "", raw: false });
      if (!rows.length) throw new Error("The sheet has a header row but no tasks.");
      const missing = columns.filter((column) => !Object.hasOwn(rows[0], column));
      if (missing.length) throw new Error(`Missing required columns: ${missing.join(", ")}`);
      const issues: string[] = [];
      const seen = new Set<string>();
      const tasks: TaskRow[] = rows.map((row, index) => {
        const get = (column: (typeof columns)[number]) => String(row[column] ?? "").trim();
        const taskId = get("Task_ID");
        const task = {
          taskId,
          topicTitle: get("Topic_Title"),
          facultyName: get("Faculty_Name"),
          videoFilePathOrDriveLink: get("Video_File_Path_Or_Drive_Link"),
          publishDateTime: get("Publish_DateTime"),
          additionalNotes: get("Additional_Notes"),
        };
        const empty = [task.taskId, task.topicTitle, task.facultyName, task.videoFilePathOrDriveLink, task.publishDateTime].some((value) => !value);
        if (empty) issues.push(`Row ${index + 2}: required values are missing.`);
        if (taskId && seen.has(taskId)) issues.push(`Row ${index + 2}: duplicate Task_ID ${taskId}.`);
        seen.add(taskId);
        return task;
      });
      if (issues.length) throw new Error(issues.slice(0, 3).join(" "));
      const response = await fetch("/api/tasks", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ rows: tasks }) });
      const result = await response.json();
      if (!response.ok) {
        if (result.importedCount) onImported();
        throw new Error(result.error ?? "Task import failed.");
      }
      toast.success(`${result.count} task${result.count === 1 ? "" : "s"} sent to the pipeline.`, { description: "The task queue has been refreshed." });
      onImported();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to read this task sheet.");
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  function onInput(event: ChangeEvent<HTMLInputElement>) {
    void importFile(event.target.files?.[0]);
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    void importFile(event.dataTransfer.files[0]);
  }

  return (
    <section className={`upload-panel ${dragging ? "upload-panel-active" : ""}`} onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={onDrop} aria-label="Task spreadsheet upload">
      <input ref={fileInput} className="sr-only" type="file" accept=".xlsx,.csv" onChange={onInput} aria-label="Choose an Excel or CSV task sheet" />
      <span className="upload-icon"><FileSpreadsheet size={18} /></span>
      <div className="min-w-0 flex-1"><p className="text-sm font-semibold">Add tasks to the pipeline</p><p className="mt-1 text-xs text-muted-foreground">Drop a task sheet here, or choose an .xlsx / .csv file.</p>{fileName && <p className="mt-1 truncate text-[11px] text-primary">{fileName}</p>}</div>
      <div className="flex shrink-0 items-center gap-2">
        <a className="template-link hidden items-center gap-1.5 sm:inline-flex" href="/api/tasks/template"><FileDown size={14} />Sample template</a>
        <Button size="sm" variant="secondary" onClick={() => fileInput.current?.click()} disabled={busy}>{busy ? <LoaderCircle size={14} className="animate-spin" /> : <UploadCloud size={14} />}{busy ? "Importing" : "Choose file"}</Button>
      </div>
      <a className="template-link mt-2 inline-flex items-center gap-1.5 sm:hidden" href="/api/tasks/template"><FileDown size={14} />Download sample template</a>
    </section>
  );
}