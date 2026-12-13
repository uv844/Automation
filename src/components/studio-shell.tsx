"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Activity, ArrowUpRight, CheckCheck, ChevronDown, KeyRound, LayoutDashboard, LogOut, Moon, Settings2, Sun, UserRound, Users2, X } from "lucide-react";
import { type FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useTheme } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { UserRole } from "@/lib/types";

type ShellUser = { name: string; email: string; role: UserRole };

const adminNav = [
  { href: "/dashboard", label: "Command center", icon: LayoutDashboard },
  { href: "/approvals", label: "Review studio", icon: CheckCheck },
  { href: "/team", label: "Team", icon: Users2 },
  { href: "/settings", label: "Integrations", icon: Settings2 },
];

export function StudioShell({ user, children }: { user: ShellUser; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [loggingOut, setLoggingOut] = useState(false);
  const [profileMenuAnchor, setProfileMenuAnchor] = useState<"sidebar" | "topbar" | null>(null);
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const sidebarProfileRef = useRef<HTMLDivElement>(null);
  const topbarProfileRef = useRef<HTMLDivElement>(null);
  const passwordDialogRef = useRef<HTMLElement>(null);
  const navigation = user.role === "ADMIN" ? adminNav : adminNav.slice(1, 2);

  async function logout() {
    setProfileMenuAnchor(null);
    setLoggingOut(true);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Could not sign out. Please try again.");
      router.replace("/login");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not sign out.");
    } finally {
      setLoggingOut(false);
    }
  }

  function openPasswordDialog() {
    setProfileMenuAnchor(null);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPasswordDialogOpen(true);
  }

  const closePasswordDialog = useCallback(() => {
    if (passwordSaving) return;
    setPasswordDialogOpen(false);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  }, [passwordSaving]);

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error("The new passwords do not match.");
      return;
    }
    setPasswordSaving(true);
    try {
      const response = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(typeof result?.error === "string" ? result.error : "Could not update your password.");
      }
      toast.success("Password updated.");
      setPasswordDialogOpen(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update your password.");
    } finally {
      setPasswordSaving(false);
    }
  }

  function profileMenu(position: "sidebar" | "topbar") {
    return (
      <div
        role="menu"
        aria-label="Profile actions"
        className={`absolute z-50 w-48 rounded-md border border-border bg-surface-raised p-1 shadow-lg ${position === "sidebar" ? "bottom-full left-0 mb-2" : "right-0 top-full mt-2"}`}
      >
        <button type="button" role="menuitem" className="flex min-h-10 w-full cursor-pointer items-center gap-2 rounded px-3 text-left text-xs hover:bg-muted" onClick={openPasswordDialog}>
          <KeyRound size={14} aria-hidden="true" />
          Change password
        </button>
        <button type="button" role="menuitem" className="flex min-h-10 w-full cursor-pointer items-center gap-2 rounded px-3 text-left text-xs text-destructive hover:bg-muted" onClick={() => void logout()} disabled={loggingOut}>
          <LogOut size={14} aria-hidden="true" />
          {loggingOut ? "Signing out…" : "Log out"}
        </button>
      </div>
    );
  }

  useEffect(() => {
    if (!profileMenuAnchor) return;
    function onPointerDown(event: PointerEvent) {
      const target = event.target;
      const activeRef = profileMenuAnchor === "sidebar" ? sidebarProfileRef : topbarProfileRef;
      if (target instanceof Node && !activeRef.current?.contains(target)) setProfileMenuAnchor(null);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setProfileMenuAnchor(null);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [profileMenuAnchor]);

  useEffect(() => {
    if (!passwordDialogOpen) return;
    const dialog = passwordDialogRef.current;
    const selector = "button:not(:disabled), input:not(:disabled)";
    const focusable = Array.from(dialog?.querySelectorAll<HTMLElement>(selector) ?? []);
    focusable[0]?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closePasswordDialog();
      if (event.key !== "Tab" || !focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [passwordDialogOpen, closePasswordDialog]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <aside className="studio-rail fixed inset-y-0 left-0 z-30 hidden w-[224px] flex-col border-r border-border bg-surface lg:flex">
        <Link href={user.role === "ADMIN" ? "/dashboard" : "/approvals"} className="flex h-[72px] items-center gap-3 border-b border-border px-5" aria-label="Studio Relay home">
          <span className="brand-mark"><Activity size={17} strokeWidth={2.2} /></span>
          <span><span className="block text-[15px] font-bold leading-tight">Studio Relay</span><span className="mt-1 block text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Creator operations</span></span>
        </Link>
        <div className="px-3 pt-6">
          <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Workspace</p>
          <nav aria-label="Main navigation" className="space-y-1">
            {navigation.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`));
              return <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`nav-link ${active ? "nav-link-active" : ""}`}><Icon size={16} aria-hidden="true" /><span>{label}</span>{label === "Review studio" && <span className="nav-count">Live</span>}</Link>;
            })}
          </nav>
        </div>
        <div ref={sidebarProfileRef} className="relative mt-auto p-3">
          <div className="workflow-health mb-3"><span className="health-dot" /><span className="min-w-0 flex-1"><span className="block text-xs font-semibold">Workflow connected</span><span className="block truncate text-[10px] text-muted-foreground">Secure server connection</span></span><ArrowUpRight size={13} className="text-muted-foreground" aria-hidden="true" /></div>
          <button type="button" className="user-card" onClick={() => setProfileMenuAnchor((current) => current === "sidebar" ? null : "sidebar")} aria-label={`Open profile actions for ${user.name}`} aria-haspopup="menu" aria-expanded={profileMenuAnchor === "sidebar"}>
            <span className="avatar">{user.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</span>
            <span className="min-w-0 flex-1 text-left"><span className="block truncate text-xs font-semibold">{user.name}</span><span className="mt-0.5 block text-[10px] text-muted-foreground">{user.role === "ADMIN" ? "Studio admin" : "Thumbnail editor"}</span></span>
            <ChevronDown size={14} className="text-muted-foreground" aria-hidden="true" />
          </button>
          {profileMenuAnchor === "sidebar" && profileMenu("sidebar")}
        </div>
      </aside>

      <div className="lg:pl-[224px]">
        <header className="studio-topbar sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border bg-surface/95 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-2 lg:hidden"><span className="brand-mark brand-mark-small"><Activity size={14} /></span><span className="text-sm font-bold">Studio Relay</span></div>
          <div className="hidden items-center gap-2 text-xs text-muted-foreground lg:flex"><span>Creator studio</span><span aria-hidden="true">/</span><span className="font-medium text-foreground">{navigation.find((item) => item.href === pathname)?.label ?? "Workspace"}</span></div>
          <div className="ml-auto flex items-center gap-2">
            <span className="topbar-live hidden items-center gap-2 text-[11px] text-muted-foreground sm:inline-flex"><span className="health-dot" />Pipeline heartbeat</span>
            <Button variant="ghost" size="icon" aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"} title="Toggle theme" onClick={toggleTheme}>{theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}</Button>
            <div className="hidden h-6 w-px bg-border sm:block" />
            <div ref={topbarProfileRef} className="relative">
              <button type="button" className="top-user hidden items-center gap-2 rounded px-2 py-1.5 hover:bg-muted sm:flex" onClick={() => setProfileMenuAnchor((current) => current === "topbar" ? null : "topbar")} aria-label={`Open profile actions for ${user.name}`} aria-haspopup="menu" aria-expanded={profileMenuAnchor === "topbar"}>
                <span className="avatar avatar-small">{user.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</span>
                <span className="max-w-[120px] truncate text-xs font-medium">{user.name}</span>
                <ChevronDown size={13} className="text-muted-foreground" />
              </button>
              <button type="button" className="flex size-10 items-center justify-center rounded text-muted-foreground hover:bg-muted sm:hidden" onClick={() => setProfileMenuAnchor((current) => current === "topbar" ? null : "topbar")} aria-label={`Open profile actions for ${user.name}`} aria-haspopup="menu" aria-expanded={profileMenuAnchor === "topbar"}><UserRound size={16} /></button>
              {profileMenuAnchor === "topbar" && profileMenu("topbar")}
            </div>
          </div>
        </header>
        <main className="studio-main mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 xl:px-9">{children}</main>
      </div>

      <nav className="mobile-nav fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-border bg-surface px-2 pb-[env(safe-area-inset-bottom)] pt-1.5 lg:hidden" aria-label="Mobile navigation">
        {navigation.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`mobile-nav-link ${active ? "mobile-nav-active" : ""}`}><Icon size={18} /><span>{label}</span></Link>;
        })}
      </nav>
      {passwordDialogOpen && <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closePasswordDialog(); }}><section ref={passwordDialogRef} className="invite-dialog" role="dialog" aria-modal="true" aria-labelledby="password-title" aria-describedby="password-description"><div className="flex items-start justify-between"><div><p className="eyebrow mb-2"><span className="eyebrow-rule" />ACCOUNT SECURITY</p><h2 id="password-title" className="font-display text-2xl">Change password</h2><p id="password-description" className="mt-1 text-xs text-muted-foreground">Confirm your current password, then choose a new one.</p></div><button type="button" className="table-icon-link" onClick={closePasswordDialog} disabled={passwordSaving} aria-label="Close password dialog"><X size={16} /></button></div><form onSubmit={changePassword} className="mt-6 space-y-4"><label className="form-label">Current password<Input type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required /></label><label className="form-label">New password<Input type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} minLength={12} required /><span className="text-[10px] font-normal text-muted-foreground">12 characters minimum.</span></label><label className="form-label">Confirm new password<Input type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} minLength={12} required /></label><div className="flex justify-end gap-2 border-t border-border pt-4"><Button type="button" variant="secondary" onClick={closePasswordDialog} disabled={passwordSaving}>Cancel</Button><Button type="submit" disabled={passwordSaving}>{passwordSaving ? "Updating…" : "Update password"}</Button></div></form></section></div>}
    </div>
  );
}