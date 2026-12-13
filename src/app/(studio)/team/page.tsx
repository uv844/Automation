"use client";

import { FormEvent, useEffect, useState } from "react";
import { KeyRound, MoreHorizontal, Plus, Search, ShieldCheck, Trash2, UserRound, UserRoundX, Users2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type TeamUser = { id: string; name: string; email: string; role: string; status: string; lastActiveAt: string | null; createdAt: string };

export default function TeamPage() {
  const [users, setUsers] = useState<TeamUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [saving, setSaving] = useState(false);
  const [passwordTarget, setPasswordTarget] = useState<TeamUser | null>(null);
  const [temporaryPassword, setTemporaryPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TeamUser | null>(null);
  const [deleteSaving, setDeleteSaving] = useState(false);

  async function load() {
    try {
      const response = await fetch("/api/team", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not load team.");
      setUsers(result.users);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Unable to load team."); }
    finally { setLoading(false); }
  }

  useEffect(() => { void load(); }, []);

  useEffect(() => {
    if (!dialogOpen && !passwordTarget && !deleteTarget) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const dialog = document.querySelector<HTMLElement>("[role='dialog']");
    const selector = "button:not(:disabled), input:not(:disabled), [href], [tabindex]:not([tabindex='-1'])";
    const focusable = Array.from(dialog?.querySelectorAll<HTMLElement>(selector) ?? []);
    focusable[0]?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setDialogOpen(false);
        setPasswordTarget(null);
        setDeleteTarget(null);
      }
      if (event.key !== "Tab" || !focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus();
    };
  }, [dialogOpen, passwordTarget, deleteTarget]);

  async function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await fetch("/api/team", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(form) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not create editor.");
      setUsers((current) => [result.user, ...current]);
      setForm({ name: "", email: "", password: "" });
      setDialogOpen(false);
      toast.success("Editor account created", { description: "Share the temporary password securely." });
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not create editor."); }
    finally { setSaving(false); }
  }

  async function toggleUser(user: TeamUser) {
    const status = user.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    setUsers((current) => current.map((item) => item.id === user.id ? { ...item, status } : item));
    try {
      const response = await fetch(`/api/team/${encodeURIComponent(user.id)}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ status }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not update this account.");
      toast.success(status === "ACTIVE" ? "Editor access restored." : "Editor access revoked.");
    } catch (error) { setUsers((current) => current.map((item) => item.id === user.id ? { ...item, status: user.status } : item)); toast.error(error instanceof Error ? error.message : "Could not update account."); }
  }

  async function resetPassword(user: TeamUser) {
    setPasswordTarget(user);
    setTemporaryPassword("");
  }

  async function saveTemporaryPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!passwordTarget) return;
    setPasswordSaving(true);
    try {
      const response = await fetch(`/api/team/${encodeURIComponent(passwordTarget.id)}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ temporaryPassword }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not reset password.");
      toast.success(`Temporary password updated for ${passwordTarget.name}.`);
      setPasswordTarget(null);
      setTemporaryPassword("");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not reset password."); }
    finally { setPasswordSaving(false); }
  }

  async function permanentlyDeleteUser() {
    if (!deleteTarget) return;
    setDeleteSaving(true);
    try {
      const response = await fetch(`/api/team/${encodeURIComponent(deleteTarget.id)}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not delete this account.");
      setUsers((current) => current.filter((user) => user.id !== deleteTarget.id));
      toast.success(`${deleteTarget.name} was permanently deleted.`);
      setDeleteTarget(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete this account.");
    } finally { setDeleteSaving(false); }
  }

  const filtered = users.filter((user) => `${user.name} ${user.email}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-5 pb-20 lg:pb-6">
      <div className="page-heading flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow mb-2"><span className="eyebrow-rule" />PEOPLE / ACCESS</p><h1 className="font-display text-[34px] leading-none sm:text-[40px]">Team & editors</h1><p className="mt-2 text-xs text-muted-foreground">Manage who can review thumbnails in this studio.</p></div><Button onClick={() => setDialogOpen(true)}><Plus size={15} />Add editor</Button></div>

      <div className="team-summary"><div className="team-summary-main"><span className="section-icon"><Users2 size={16} /></span><div><p className="text-xs font-semibold">Studio access</p><p className="mt-1 text-[10px] text-muted-foreground">{users.filter((user) => user.status === "ACTIVE").length} active accounts · roles are enforced on the server</p></div></div><label className="team-search"><Search size={14} /><span className="sr-only">Search team</span><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search people" /></label></div>

      <div className="overflow-hidden rounded-md border border-border bg-surface"><div className="overflow-x-auto"><table className="team-table w-full min-w-[760px] text-left"><thead><tr><th>Person</th><th>Role</th><th>Status</th><th>Last active</th><th className="text-right">Account actions</th></tr></thead><tbody>
        {filtered.map((user) => <tr key={user.id}><td><div className="flex items-center gap-3"><span className={`avatar ${user.role === "ADMIN" ? "avatar-admin" : ""}`}>{user.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</span><div><p className="text-xs font-semibold">{user.name}</p><p className="mt-1 text-[10px] text-muted-foreground">{user.email}</p></div></div></td><td><span className={`role-pill ${user.role === "ADMIN" ? "role-admin" : ""}`}>{user.role === "ADMIN" ? <ShieldCheck size={12} /> : <UserRound size={12} />}{user.role}</span></td><td><span className={`team-status ${user.status === "ACTIVE" ? "team-status-active" : "team-status-suspended"}`}><span />{user.status === "ACTIVE" ? "Active" : "Suspended"}</span></td><td><span className="text-[11px] text-muted-foreground">{user.lastActiveAt ? new Date(user.lastActiveAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "Never"}</span></td><td><div className="flex justify-end gap-1"><button type="button" className="table-icon-link" onClick={() => void resetPassword(user)} aria-label={`Reset password for ${user.name}`} title="Reset password"><KeyRound size={14} /></button>{user.role !== "ADMIN" && <><button type="button" className={`table-icon-link ${user.status === "ACTIVE" ? "text-destructive" : "text-primary"}`} onClick={() => void toggleUser(user)} aria-label={user.status === "ACTIVE" ? `Revoke access for ${user.name}` : `Restore access for ${user.name}`} title={user.status === "ACTIVE" ? "Revoke access" : "Restore access"}>{user.status === "ACTIVE" ? <UserRoundX size={14} /> : <MoreHorizontal size={14} />}</button><button type="button" className="table-icon-link text-destructive cursor-pointer" onClick={() => setDeleteTarget(user)} aria-label={`Delete ${user.name} permanently`} title="Delete permanently"><Trash2 size={14} /></button></>}</div></td></tr>)}
        {!filtered.length && <tr><td colSpan={5} className="py-16 text-center text-xs text-muted-foreground">{loading ? "Loading accounts…" : "No matching people found."}</td></tr>}
      </tbody></table></div><div className="border-t border-border px-4 py-2.5 text-[10px] text-muted-foreground">{filtered.length} account{filtered.length === 1 ? "" : "s"}</div></div>

      {dialogOpen && <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDialogOpen(false); }}><section className="invite-dialog" role="dialog" aria-modal="true" aria-labelledby="invite-title"><div className="flex items-start justify-between"><div><p className="eyebrow mb-2"><span className="eyebrow-rule" />NEW ACCESS</p><h2 id="invite-title" className="font-display text-2xl">Add a thumbnail editor</h2><p className="mt-1 text-xs text-muted-foreground">Editors can only open the Thumbnail Review Studio.</p></div><button type="button" className="table-icon-link" onClick={() => setDialogOpen(false)} aria-label="Close invite dialog"><X size={16} /></button></div><form onSubmit={invite} className="mt-6 space-y-4"><label className="form-label">Full name<Input value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} minLength={2} required autoFocus /></label><label className="form-label">Email<Input type="email" autoComplete="email" value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} required /></label><label className="form-label">Temporary password<Input type="password" autoComplete="new-password" value={form.password} onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))} minLength={12} required /><span className="text-[10px] font-normal text-muted-foreground">12 characters minimum. Share it through a secure channel.</span></label><div className="flex justify-end gap-2 border-t border-border pt-4"><Button type="button" variant="secondary" onClick={() => setDialogOpen(false)}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? "Creating…" : "Create editor"}</Button></div></form></section></div>}
      {passwordTarget && <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setPasswordTarget(null); }}><section className="invite-dialog" role="dialog" aria-modal="true" aria-labelledby="password-title"><div className="flex items-start justify-between"><div><p className="eyebrow mb-2"><span className="eyebrow-rule" />ACCOUNT SECURITY</p><h2 id="password-title" className="font-display text-2xl">Reset editor password</h2><p className="mt-1 text-xs text-muted-foreground">Set a temporary password for {passwordTarget.name}.</p></div><button type="button" className="table-icon-link" onClick={() => setPasswordTarget(null)} aria-label="Close password reset dialog"><X size={16} /></button></div><form onSubmit={saveTemporaryPassword} className="mt-6 space-y-4"><label className="form-label">New temporary password<Input type="password" autoComplete="new-password" value={temporaryPassword} onChange={(event) => setTemporaryPassword(event.target.value)} minLength={12} required autoFocus /><span className="text-[10px] font-normal text-muted-foreground">12 characters minimum. Share it through a secure channel.</span></label><div className="flex justify-end gap-2 border-t border-border pt-4"><Button type="button" variant="secondary" onClick={() => setPasswordTarget(null)}>Cancel</Button><Button type="submit" disabled={passwordSaving}>{passwordSaving ? "Updating…" : "Update password"}</Button></div></form></section></div>}
      {deleteTarget && <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !deleteSaving) setDeleteTarget(null); }}><section className="invite-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-title" aria-describedby="delete-description"><div className="flex items-start justify-between"><div><p className="eyebrow mb-2"><span className="eyebrow-rule" />PERMANENT ACTION</p><h2 id="delete-title" className="font-display text-2xl">Delete editor account?</h2></div><button type="button" className="table-icon-link" onClick={() => setDeleteTarget(null)} disabled={deleteSaving} aria-label="Close delete confirmation"><X size={16} /></button></div><p id="delete-description" className="mt-4 text-sm leading-6 text-muted-foreground">This permanently deletes <span className="font-semibold text-foreground">{deleteTarget.name} ({deleteTarget.email})</span> and removes their access. This cannot be undone. Existing task records will be retained.</p><div className="mt-6 flex justify-end gap-2 border-t border-border pt-4"><Button type="button" variant="secondary" onClick={() => setDeleteTarget(null)} disabled={deleteSaving}>Cancel</Button><Button type="button" variant="destructive" onClick={() => void permanentlyDeleteUser()} disabled={deleteSaving}>{deleteSaving ? "Deleting…" : "Delete permanently"}</Button></div></section></div>}
    </div>
  );
}