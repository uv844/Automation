import { useState } from "react";
import { ChevronDown, ChevronRight, ExternalLink, FileWarning, ListFilter } from "lucide-react";
import type { StudioTask } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/status-badge";

export function TaskTable({ tasks }: { tasks: StudioTask[] }) {
  const [filter, setFilter] = useState("ALL");
  const [expanded, setExpanded] = useState<string | null>(null);
  const visible = filter === "ALL" ? tasks : tasks.filter((task) => task.stage === filter);

  return (
    <div className="overflow-hidden rounded-md border border-border bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div><h2 className="text-sm font-semibold">Live task execution</h2><p className="mt-0.5 text-[11px] text-muted-foreground">Updates every five seconds</p></div>
        <label className="filter-select"><ListFilter size={14} aria-hidden="true" /><span className="sr-only">Filter tasks by stage</span><select value={filter} onChange={(event) => setFilter(event.target.value)}><option value="ALL">All stages</option><option value="QUEUED">Queued</option><option value="AWAITING_APPROVAL">Awaiting approval</option><option value="REFINING_THUMBNAIL">Refining</option><option value="SCHEDULED">Scheduled</option><option value="FAILED">Failed</option></select></label>
      </div>
      <div className="overflow-x-auto">
        <table className="task-table w-full min-w-[860px] border-collapse text-left">
          <thead><tr><th>Task</th><th>Pipeline stage</th><th>Publish time</th><th>Updated</th><th className="text-right">Details</th></tr></thead>
          <tbody>
            {visible.map((task) => <TaskRow key={task.id} task={task} expanded={expanded === task.id} onToggle={() => setExpanded(expanded === task.id ? null : task.id)} />)}
            {!visible.length && <tr><td colSpan={5} className="py-16 text-center"><div className="empty-mark"><ListFilter size={18} /></div><p className="mt-3 text-sm font-medium">No tasks in this view</p><p className="mt-1 text-xs text-muted-foreground">Import a task sheet to start a new workflow.</p></td></tr>}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between border-t border-border px-4 py-2.5 text-[10px] text-muted-foreground"><span>{visible.length} task{visible.length === 1 ? "" : "s"} shown</span><span className="font-mono">POLL / 05 SEC</span></div>
    </div>
  );
}

function TaskRow({ task, expanded, onToggle }: { task: StudioTask; expanded: boolean; onToggle: () => void }) {
  const logs = Array.isArray(task.logs) ? task.logs : [];
  return <>
    <tr className={`task-row ${task.stage === "FAILED" ? "task-row-failed" : ""}`}>
      <td><div className="flex items-start gap-2.5"><span className="task-index">{task.taskId.slice(-3)}</span><div className="min-w-0"><p className="max-w-[360px] truncate text-xs font-semibold">{task.topicTitle}</p><p className="mt-1 flex items-center gap-2 text-[10px] text-muted-foreground"><span className="font-mono">{task.taskId}</span><span>·</span><span>{task.facultyName}</span></p></div></div></td>
      <td><StatusBadge stage={task.stage} /></td>
      <td><span className="whitespace-nowrap text-xs">{formatDate(task.publishDateTime)}</span></td>
      <td><span className="whitespace-nowrap text-[11px] text-muted-foreground">{formatDate(task.updatedAt, { timeStyle: "short", dateStyle: "medium" })}</span></td>
      <td><div className="flex items-center justify-end gap-2">{task.youtubeStudioUrl && task.stage === "SCHEDULED" && <a className="table-icon-link" href={task.youtubeStudioUrl} target="_blank" rel="noreferrer" aria-label={`Open ${task.topicTitle} in YouTube Studio`} title="Open in YouTube Studio"><ExternalLink size={14} /></a>}{task.stage === "FAILED" && <FileWarning size={14} className="text-destructive" aria-hidden="true" />}<button type="button" className="table-icon-link" onClick={onToggle} aria-expanded={expanded} aria-label={`${expanded ? "Hide" : "Show"} logs for ${task.topicTitle}`}>{expanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}</button></div></td>
    </tr>
    {expanded && <tr className="log-row"><td colSpan={5}><div className="log-drawer">{task.errorMessage && <p className="mb-2 flex items-start gap-2 text-xs text-destructive"><FileWarning size={14} className="mt-0.5 shrink-0" />{task.errorMessage}</p>}{logs.length ? <ul className="space-y-1">{logs.map((line, index) => <li key={`${task.id}-${index}`} className="font-mono text-[10px] text-muted-foreground">{line}</li>)}</ul> : <p className="text-xs text-muted-foreground">No pipeline events recorded.</p>}</div></td></tr>}
  </>;
}