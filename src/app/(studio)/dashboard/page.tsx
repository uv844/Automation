"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Activity, AlertTriangle, ArrowDownToLine, CheckCircle2, Clock3, Layers3, LoaderCircle, Radio, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { TaskDropzone } from "@/components/task-dropzone";
import { TaskTable } from "@/components/task-table";
import type { StudioTask } from "@/lib/types";
import { toast } from "sonner";

export default function DashboardPage() {
  const [tasks, setTasks] = useState<StudioTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const stageSnapshot = useRef<Map<string, string>>(new Map());
  const snapshotReady = useRef(false);

  const refresh = useCallback(async (quiet = false) => {
    try {
      const response = await fetch("/api/tasks", { cache: "no-store" });
      if (response.status === 401 || response.status === 403) throw new Error("Your Admin session is no longer active.");
      if (!response.ok) throw new Error("Could not load pipeline tasks.");
      const result = await response.json();
      const currentSnapshot = new Map<string, string>();
      for (const task of result.tasks as StudioTask[]) {
        currentSnapshot.set(task.taskId, task.stage);
        const previousStage = stageSnapshot.current.get(task.taskId);
        if (snapshotReady.current && previousStage && previousStage !== task.stage) {
          const label = task.stage.replaceAll("_", " ").toLowerCase();
          toast.info(`${task.taskId} moved to ${label}.`, { description: task.topicTitle });
        }
      }
      stageSnapshot.current = currentSnapshot;
      snapshotReady.current = true;
      setTasks(result.tasks);
      setUpdatedAt(new Date());
    } catch (error) {
      if (!quiet) toast.error(error instanceof Error ? error.message : "Could not refresh tasks.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => { if (document.visibilityState === "visible") void refresh(true); }, 5000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const counts = {
    queued: tasks.filter((task) => task.stage === "QUEUED").length,
    approval: tasks.filter((task) => task.stage === "AWAITING_APPROVAL").length,
    rendering: tasks.filter((task) => ["FETCHING_ASSETS", "DRAFTING_BRIEF", "GENERATING_THUMBNAIL", "REFINING_THUMBNAIL", "UPLOADING_TO_YOUTUBE"].includes(task.stage)).length,
    scheduled: tasks.filter((task) => task.stage === "SCHEDULED").length,
    failed: tasks.filter((task) => task.stage === "FAILED").length,
  };

  const stats = [
    { label: "Total queued", value: counts.queued, icon: Layers3, className: "metric-neutral", footnote: "Ready for workflow" },
    { label: "Awaiting approval", value: counts.approval, icon: Clock3, className: "metric-approval", footnote: "Needs a human review" },
    { label: "Rendering / refining", value: counts.rendering, icon: Activity, className: "metric-running", footnote: "In active production" },
    { label: "Scheduled on YouTube", value: counts.scheduled, icon: CheckCircle2, className: "metric-scheduled", footnote: "On the publishing calendar" },
    { label: "Failed", value: counts.failed, icon: AlertTriangle, className: "metric-failed", footnote: "Requires attention" },
  ];

  return (
    <div className="space-y-5 pb-20 lg:pb-6">
      <div className="page-heading flex flex-wrap items-end justify-between gap-4">
        <div><p className="eyebrow mb-2"><span className="eyebrow-rule" />PIPELINE / OVERVIEW</p><h1 className="font-display text-[34px] leading-none sm:text-[40px]">Command center</h1><p className="mt-2 text-xs text-muted-foreground">Today’s work, from source sheet to scheduled premiere.</p></div>
        <div className="flex items-center gap-2 text-[11px] text-muted-foreground"><span className="health-dot" /><span>{updatedAt ? `Synced ${updatedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "Connecting"}</span><button type="button" className="table-icon-link ml-1" onClick={() => void refresh()} aria-label="Refresh pipeline tasks" title="Refresh now"><Radio size={14} /></button></div>
      </div>

      <motion.section initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.18 }} className="metric-grid" aria-label="Pipeline summary">
        {stats.map(({ label, value, icon: Icon, className, footnote }, index) => <article key={label} className={`metric-card ${className}`} style={{ animationDelay: `${index * 35}ms` }}><div className="flex items-start justify-between"><span className="metric-icon"><Icon size={16} aria-hidden="true" /></span><span className="metric-kicker">{index === 0 ? "QUEUE" : `0${index}`}</span></div><p className="mt-4 font-mono text-[30px] leading-none tabular-nums">{loading ? <span className="skeleton inline-block h-7 w-10 rounded" /> : value}</p><p className="mt-2 text-xs font-semibold">{label}</p><p className="mt-1 text-[10px] text-muted-foreground">{footnote}</p></article>)}
      </motion.section>

      <TaskDropzone onImported={() => void refresh()} />

      <section>
        <div className="mb-3 flex items-center justify-between gap-3"><div className="flex items-center gap-2"><Sparkles size={15} className="text-accent" /><span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Production queue</span></div><span className="font-mono text-[10px] text-muted-foreground">{loading ? <LoaderCircle size={12} className="animate-spin" /> : `${tasks.length} TOTAL`}</span></div>
        <TaskTable tasks={tasks} />
      </section>
      <a href="/api/tasks/template" className="sr-only" aria-label="Download task sheet template"><ArrowDownToLine size={1} />Download sample template</a>
    </div>
  );
}