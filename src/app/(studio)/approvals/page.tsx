"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, CheckCheck, ChevronLeft, ChevronRight, CircleHelp, Clock3, Eye, EyeOff, ImagePlus, LoaderCircle, MessageSquareText, RotateCcw, Send, ShieldCheck, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import type { StudioTask } from "@/lib/types";
import { formatDate } from "@/lib/utils";

const quickFeedback = ["Increase text contrast", "Make faculty cutout larger", "Simplify hook text", "Brighter background"];

export default function ApprovalsPage() {
  const [tasks, setTasks] = useState<StudioTask[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState("ALL");
  const [feedback, setFeedback] = useState("");
  const [safeZone, setSafeZone] = useState(false);
  const [mobilePreview, setMobilePreview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const feedbackRef = useRef<HTMLTextAreaElement>(null);
  const queueSnapshot = useRef<Set<string>>(new Set());
  const snapshotReady = useRef(false);

  const refresh = useCallback(async (quiet = false) => {
    try {
      const response = await fetch("/api/approvals", { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load the review queue.");
      const result = await response.json() as { tasks: StudioTask[] };
      const nextSnapshot = new Set(result.tasks.map((task) => task.taskId));
      if (snapshotReady.current) {
        for (const task of result.tasks) {
          if (!queueSnapshot.current.has(task.taskId)) toast.info("A new thumbnail is ready for review.", { description: task.topicTitle });
        }
      }
      queueSnapshot.current = nextSnapshot;
      snapshotReady.current = true;
      setTasks(result.tasks);
      setSelectedId((current) => current && result.tasks.some((task) => task.taskId === current) ? current : result.tasks[0]?.taskId ?? null);
    } catch (error) {
      if (!quiet) toast.error(error instanceof Error ? error.message : "Unable to load drafts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => { if (document.visibilityState === "visible") void refresh(true); }, 5000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const activeTasks = useMemo(() => filter === "ALL" ? tasks : tasks.filter((task) => filter === "REVISION" ? task.stage === "REFINING_THUMBNAIL" : task.stage === "AWAITING_APPROVAL"), [filter, tasks]);
  const selected = activeTasks.find((task) => task.taskId === selectedId) ?? activeTasks[0] ?? null;

  const moveSelection = useCallback((direction: number) => {
    if (!activeTasks.length) return;
    const currentIndex = activeTasks.findIndex((task) => task.taskId === selected?.taskId);
    const nextIndex = (currentIndex + direction + activeTasks.length) % activeTasks.length;
    setSelectedId(activeTasks[nextIndex]?.taskId ?? null);
  }, [activeTasks, selected?.taskId]);

  const submitReview = useCallback(async (action: "approve" | "revise") => {
    if (!selected || submitting || selected.stage === "REFINING_THUMBNAIL") return;
    if (action === "revise" && !feedback.trim()) {
      feedbackRef.current?.focus();
      toast.error("Add a note before requesting changes.");
      return;
    }
    setSubmitting(true);
    const taskId = selected.taskId;
    const previousStage = selected.stage;
    setTasks((current) => current.filter((task) => task.taskId !== taskId));
    setSelectedId((current) => current === taskId ? activeTasks.find((task) => task.taskId !== taskId)?.taskId ?? null : current);
    try {
      const response = await fetch(`/api/tasks/${encodeURIComponent(taskId)}/approval`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action, feedback: feedback.trim() }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "The review could not be submitted.");
      toast.success(action === "approve" ? "Approved and sent to YouTube" : "Revision requested", { description: action === "approve" ? `${taskId} is moving to publishing.` : `${taskId} returned to the refinement loop.` });
      setFeedback("");
    } catch (error) {
      setTasks((current) => [{ ...selected, stage: previousStage }, ...current.filter((task) => task.taskId !== taskId)]);
      setSelectedId(taskId);
      toast.error(error instanceof Error ? error.message : "Unable to sync this review.");
    } finally {
      setSubmitting(false);
      void refresh(true);
    }
  }, [activeTasks, feedback, refresh, selected, submitting]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target?.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target?.tagName ?? "")) return;
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowUp") { event.preventDefault(); moveSelection(-1); }
      if (event.key === "ArrowRight" || event.key === "ArrowDown") { event.preventDefault(); moveSelection(1); }
      if (event.key.toLowerCase() === "a" && selected) { event.preventDefault(); void submitReview("approve"); }
      if (event.key.toLowerCase() === "r") { event.preventDefault(); feedbackRef.current?.focus(); }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [moveSelection, selected, submitReview]);

  const addChip = (value: string) => setFeedback((current) => current.trim() ? `${current.trim()}\n${value}` : value);

  return (
    <div className="space-y-5 pb-20 lg:pb-6">
      <div className="page-heading flex flex-wrap items-end justify-between gap-4">
        <div><p className="eyebrow mb-2"><span className="eyebrow-rule" />CREATIVE / APPROVALS</p><h1 className="font-display text-[34px] leading-none sm:text-[40px]">Review studio</h1><p className="mt-2 text-xs text-muted-foreground">One frame at a time. Every draft has its context.</p></div>
        <div className="flex items-center gap-2 rounded border border-border bg-surface px-3 py-2 text-[11px] text-muted-foreground"><span className="health-dot" />{tasks.length} waiting in queue</div>
      </div>

      <div className="review-layout">
        <aside className="review-queue" aria-label="Thumbnail review queue">
          <div className="flex items-center justify-between border-b border-border px-4 py-3"><div><h2 className="text-xs font-semibold">Review queue</h2><p className="mt-0.5 text-[10px] text-muted-foreground">{activeTasks.length} drafts</p></div><button type="button" className="table-icon-link" onClick={() => void refresh()} aria-label="Refresh review queue"><RotateCcw size={14} /></button></div>
          <div className="flex gap-1 border-b border-border p-2" role="group" aria-label="Filter approval drafts"><button className={`queue-filter ${filter === "ALL" ? "queue-filter-active" : ""}`} onClick={() => setFilter("ALL")}>All <span>{tasks.length}</span></button><button className={`queue-filter ${filter === "APPROVAL" ? "queue-filter-active" : ""}`} onClick={() => setFilter("APPROVAL")}>New <span>{tasks.filter((task) => task.stage === "AWAITING_APPROVAL").length}</span></button><button className={`queue-filter ${filter === "REVISION" ? "queue-filter-active" : ""}`} onClick={() => setFilter("REVISION")}>Revisions <span>{tasks.filter((task) => task.stage === "REFINING_THUMBNAIL").length}</span></button></div>
          <div className="review-queue-list">
            {activeTasks.map((task, index) => <button key={task.taskId} type="button" aria-current={selected?.taskId === task.taskId} className={`queue-item ${selected?.taskId === task.taskId ? "queue-item-selected" : ""}`} onClick={() => setSelectedId(task.taskId)}>
              <span className="queue-thumb">{task.thumbnailUrl ? <Image src={task.thumbnailUrl} alt="" fill sizes="72px" unoptimized /> : <ImagePlus size={18} />}</span>
              <span className="min-w-0 flex-1"><span className="queue-item-top"><span className="font-mono text-[9px]">{task.taskId}</span><span className={`revision-pill ${task.stage === "REFINING_THUMBNAIL" ? "revision-pill-warm" : ""}`}>{task.stage === "REFINING_THUMBNAIL" ? "Revision" : "Draft"} v{task.revisionRound}</span></span><span className="mt-1 block truncate text-[11px] font-semibold">{task.topicTitle}</span><span className="mt-1 block truncate text-[10px] text-muted-foreground">{task.facultyName}</span></span>
              <span className="sr-only">Queue position {index + 1}</span>
            </button>)}
            {!activeTasks.length && <div className="px-4 py-14 text-center"><span className="empty-mark"><CheckCheck size={18} /></span><p className="mt-3 text-xs font-medium">{loading ? "Loading drafts" : "All clear for now"}</p><p className="mt-1 text-[10px] leading-4 text-muted-foreground">New thumbnails will appear here when the pipeline is ready.</p></div>}
          </div>
          <div className="review-queue-footer"><ShieldCheck size={13} /><span>Editor access is limited to this studio.</span></div>
        </aside>

        <section className="review-main" aria-label="Selected thumbnail review">
          {selected ? <motion.div key={selected.taskId} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.16 }} className="review-main-inner">
            <header className="review-task-header"><div className="min-w-0"><div className="mb-1.5 flex flex-wrap items-center gap-2"><span className="font-mono text-[10px] text-muted-foreground">{selected.taskId}</span><StatusBadge stage={selected.stage} compact /></div><h2 className="truncate text-base font-semibold">{selected.topicTitle}</h2><p className="mt-1 text-xs text-muted-foreground">{selected.facultyName}<span className="mx-2">·</span>Publish {formatDate(selected.publishDateTime)}</p></div><div className="flex items-center gap-1.5"><button type="button" className={`preview-toggle ${safeZone ? "preview-toggle-active" : ""}`} onClick={() => setSafeZone((value) => !value)} aria-pressed={safeZone} title="Toggle mobile safe zone">{safeZone ? <Eye size={14} /> : <EyeOff size={14} />}<span>Safe zone</span></button><button type="button" className={`preview-toggle ${mobilePreview ? "preview-toggle-active" : ""}`} onClick={() => setMobilePreview((value) => !value)} aria-pressed={mobilePreview} title="Toggle mobile-size preview">{mobilePreview ? <Eye size={14} /> : <CircleHelp size={14} />}<span>Mobile</span></button></div></header>

            <div className={`preview-stage ${mobilePreview ? "preview-stage-mobile" : ""}`}>
              <div className="preview-caption"><span>THUMBNAIL PREVIEW</span><span>16:9 · 1280 × 720</span></div>
              <div className="thumbnail-frame">
                {selected.stage === "REFINING_THUMBNAIL" ? <div className="refining-placeholder"><span className="refining-spinner"><LoaderCircle size={20} /></span><strong>Revision {selected.revisionRound} in progress</strong><span>The previous frame stays out of the approval lane until the new draft arrives.</span></div> : selected.thumbnailUrl ? <Image src={selected.thumbnailUrl} alt={`Thumbnail draft for ${selected.topicTitle}`} fill sizes="(max-width: 900px) 100vw, 75vw" unoptimized className="object-contain" /> : <div className="thumbnail-placeholder"><div className="placeholder-sun" /><div className="placeholder-grid" /><span className="placeholder-kicker">CREATOR / FIELD NOTES</span><strong>{selected.topicTitle}</strong><span className="placeholder-byline">A thumbnail draft will appear here when the workflow sends its preview.</span></div>}
                {safeZone && selected.stage !== "REFINING_THUMBNAIL" && <div className="safe-overlay" aria-label="Mobile text safe zone overlay"><span>SAFE TEXT AREA</span></div>}
              </div>
              {mobilePreview && selected.stage !== "REFINING_THUMBNAIL" && <div className="mobile-preview-note"><span className="mobile-preview-frame">{selected.thumbnailUrl ? <Image src={selected.thumbnailUrl} alt="" fill sizes="160px" unoptimized /> : <span>{selected.topicTitle}</span>}</span><span><strong>Small-screen check</strong><small>Preview at 160 × 90</small></span></div>}
            </div>

            <div className="review-bottom-grid">
              <section className="review-feedback-panel"><div className="flex items-center gap-2"><MessageSquareText size={14} className="text-accent" /><h3 className="text-xs font-semibold">Request a refinement</h3></div><p className="mt-1 text-[10px] text-muted-foreground">Give the studio a specific direction for the next pass.</p><div className="feedback-chips">{quickFeedback.map((chip) => <button key={chip} type="button" className="feedback-chip" disabled={selected.stage === "REFINING_THUMBNAIL"} onClick={() => addChip(chip)}>{chip}</button>)}</div><Textarea ref={feedbackRef} value={feedback} onChange={(event) => setFeedback(event.target.value)} placeholder={selected.stage === "REFINING_THUMBNAIL" ? "Waiting for the revised draft…" : "Describe what should change in this draft…"} maxLength={4000} aria-label="Revision feedback" className="feedback-input" disabled={selected.stage === "REFINING_THUMBNAIL"} /><div className="mt-2 flex items-center justify-between"><span className="text-[10px] text-muted-foreground">{feedback.length}/4000 · shortcut R</span><Button variant="secondary" size="sm" disabled={submitting || selected.stage === "REFINING_THUMBNAIL" || !feedback.trim()} onClick={() => void submitReview("revise")}><Send size={13} />Request changes</Button></div></section>
              <section className="review-approve-panel"><span className="approve-seal"><Check size={16} /></span><div><h3 className="text-xs font-semibold">{selected.stage === "REFINING_THUMBNAIL" ? "Revision in progress" : "Ready to publish?"}</h3><p className="mt-1 max-w-[190px] text-[10px] leading-4 text-muted-foreground">{selected.stage === "REFINING_THUMBNAIL" ? "A new frame will appear here when refinement finishes." : "Approve this draft and hand it back to the YouTube schedule."}</p></div><Button className="mt-4 w-full" disabled={submitting || selected.stage === "REFINING_THUMBNAIL" || selected.stage === "UPLOADING_TO_YOUTUBE"} onClick={() => void submitReview("approve")}><CheckCheck size={15} />{submitting ? "Syncing review…" : "Approve & schedule"}</Button><span className="mt-2 block text-center text-[10px] text-muted-foreground">Shortcut <kbd>A</kbd></span></section>
            </div>
            <div className="review-key-hint"><span><ArrowLeft size={12} /><ArrowRight size={12} /> Navigate drafts</span><span><span className="keycap">R</span> Feedback</span><span><span className="keycap">A</span> Approve</span><span className="ml-auto"><Clock3 size={12} /> Revision {selected.revisionRound}</span></div>
          </motion.div> : <div className="review-empty"><span className="empty-mark"><CheckCheck size={20} /></span><h2 className="mt-3 font-display text-2xl">Nothing waiting on you.</h2><p className="mt-2 max-w-[300px] text-xs leading-5 text-muted-foreground">When the pipeline has a thumbnail ready, it will arrive here with its task context.</p></div>}
        </section>
      </div>
      <div className="sr-only" aria-live="polite">{submitting ? "Sending review decision" : "Review queue ready"}</div>
      <button type="button" className="sr-only" onClick={() => moveSelection(-1)} aria-label="Previous draft"><ChevronLeft /><ArrowUp /></button><button type="button" className="sr-only" onClick={() => moveSelection(1)} aria-label="Next draft"><ChevronRight /><ArrowDown /></button>
    </div>
  );
}