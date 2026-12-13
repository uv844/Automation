"use client";

import { FormEvent, useEffect, useState } from "react";
import { Check, CircleHelp, ExternalLink, FolderClosed, Plus, Radio, Save, ShieldCheck, Youtube } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type Channel = { id: string; name: string; channelId: string; credentialReference: string; isActive: boolean };
type StudioSettings = { facultyPhotosFolderId: string; temporaryDraftsFolderId: string; defaultVideoSourceFolderId: string; approverNotificationEmail: string };
const emptySettings: StudioSettings = { facultyPhotosFolderId: "", temporaryDraftsFolderId: "", defaultVideoSourceFolderId: "", approverNotificationEmail: "" };

export default function SettingsPage() {
  const [settings, setSettings] = useState(emptySettings);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newChannel, setNewChannel] = useState({ name: "", channelId: "", credentialReference: "" });

  async function load() {
    try {
      const response = await fetch("/api/settings", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not load studio settings.");
      setSettings({
        facultyPhotosFolderId: result.settings?.facultyPhotosFolderId ?? "",
        temporaryDraftsFolderId: result.settings?.temporaryDraftsFolderId ?? "",
        defaultVideoSourceFolderId: result.settings?.defaultVideoSourceFolderId ?? "",
        approverNotificationEmail: result.settings?.approverNotificationEmail ?? "",
      });
      setChannels(result.channels ?? []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to load settings.");
    } finally { setLoading(false); }
  }

  useEffect(() => { void load(); }, []);

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await fetch("/api/settings", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({
        facultyPhotosFolder: settings.facultyPhotosFolderId,
        temporaryDraftsFolder: settings.temporaryDraftsFolderId,
        defaultVideoSourceFolder: settings.defaultVideoSourceFolderId,
        approverNotificationEmail: settings.approverNotificationEmail,
      }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Unable to save settings.");
      setSettings({
        facultyPhotosFolderId: result.settings.facultyPhotosFolderId,
        temporaryDraftsFolderId: result.settings.temporaryDraftsFolderId,
        defaultVideoSourceFolderId: result.settings.defaultVideoSourceFolderId,
        approverNotificationEmail: result.settings.approverNotificationEmail,
      });
      toast.success("Workflow settings saved", { description: "Your latest folder and channel settings are ready to use." });
    } catch (error) { toast.error(error instanceof Error ? error.message : "Unable to save settings."); }
    finally { setSaving(false); }
  }

  async function addChannel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const response = await fetch("/api/settings/channels", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(newChannel) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not add channel.");
      setChannels((current) => [...current, result.channel]);
      setNewChannel({ name: "", channelId: "", credentialReference: "" });
      toast.success("YouTube channel profile added.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not add channel."); }
  }

  async function setActive(channel: Channel) {
    const previous = channels;
    setChannels((current) => current.map((item) => ({ ...item, isActive: item.id === channel.id })));
    try {
      const response = await fetch("/api/settings/channels", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: channel.id, active: true }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not activate channel.");
      toast.success(`${channel.name} is now the active channel.`);
    } catch (error) { setChannels(previous); toast.error(error instanceof Error ? error.message : "Could not activate channel."); }
  }

  const folderFields = [
    { key: "facultyPhotosFolderId", label: "Faculty photos", description: "Reference portraits used for thumbnail generation.", required: true },
    { key: "temporaryDraftsFolderId", label: "Temporary drafts", description: "Working folder for generated thumbnail drafts.", required: true },
    { key: "defaultVideoSourceFolderId", label: "Default video source", description: "Optional Drive folder used when a task has no direct file link.", required: false },
  ] as const;

  return (
    <div className="space-y-5 pb-20 lg:pb-6">
      <div className="page-heading flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow mb-2"><span className="eyebrow-rule" />SYSTEM / CONNECTIONS</p><h1 className="font-display text-[34px] leading-none sm:text-[40px]">Integrations</h1><p className="mt-2 text-xs text-muted-foreground">Manage folders, channel routing, and reviewer notifications.</p></div><div className="flex items-center gap-2 rounded border border-border bg-surface px-3 py-2 text-[11px] text-muted-foreground"><span className="health-dot" />Settings proxy protected</div></div>

      <form onSubmit={saveSettings} className="space-y-4">
        <Card>
          <CardHeader><div className="flex items-start gap-3"><span className="section-icon"><FolderClosed size={16} /></span><div><h2 className="text-sm font-semibold">Google Drive folders</h2><p className="mt-1 text-[11px] text-muted-foreground">Paste a Drive folder URL or its ID. URLs are normalized to folder IDs on save.</p></div></div><CircleHelp size={15} className="text-muted-foreground" aria-label="Folder IDs are validated server-side" /></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            {folderFields.map(({ key, label, description, required }) => <label key={key} className="form-label">{label}{required && <span className="ml-1 text-accent">*</span>}<Input value={settings[key]} onChange={(event) => setSettings((current) => ({ ...current, [key]: event.target.value }))} placeholder="https://drive.google.com/drive/folders/..." aria-label={label} disabled={loading} /> <span className="-mt-1 text-[10px] font-normal text-muted-foreground">{description}</span></label>)}
            <label className="form-label">Approver notification email<Input type="email" value={settings.approverNotificationEmail} onChange={(event) => setSettings((current) => ({ ...current, approverNotificationEmail: event.target.value }))} placeholder="review@studio.com" disabled={loading} /><span className="-mt-1 text-[10px] font-normal text-muted-foreground">Where the workflow sends new review alerts.</span></label>
          </CardContent>
          <div className="flex items-center justify-between border-t border-border px-4 py-3"><span className="text-[10px] text-muted-foreground">Only Admins can update workflow values.</span><Button type="submit" size="sm" disabled={saving || loading}><Save size={14} />{saving ? "Saving…" : "Save folder settings"}</Button></div>
        </Card>
      </form>

      <Card>
        <CardHeader><div className="flex items-start gap-3"><span className="section-icon youtube-icon"><Youtube size={16} /></span><div><h2 className="text-sm font-semibold">YouTube channels</h2><p className="mt-1 text-[11px] text-muted-foreground">Choose the publishing account used for new tasks.</p></div></div><Radio size={15} className="text-muted-foreground" /></CardHeader>
        <CardContent className="space-y-2">
          {channels.map((channel) => <div key={channel.id} className={`channel-row ${channel.isActive ? "channel-row-active" : ""}`}><div className="channel-avatar"><Youtube size={16} /></div><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{channel.name}</p><p className="mt-1 truncate font-mono text-[10px] text-muted-foreground">{channel.channelId}<span className="mx-2">·</span>Account reference {channel.credentialReference}</p></div>{channel.isActive ? <span className="active-channel"><Check size={12} />Active</span> : <Button size="sm" variant="secondary" onClick={() => void setActive(channel)}>Set active</Button>}</div>)}
          {!channels.length && <div className="rounded border border-dashed border-border px-4 py-6 text-center text-xs text-muted-foreground">No channel profiles yet. Add the account reference for the publishing workflow.</div>}
          <form onSubmit={addChannel} className="channel-form"><label className="form-label">Channel name<Input value={newChannel.name} onChange={(event) => setNewChannel((current) => ({ ...current, name: event.target.value }))} placeholder="Studio main" required /></label><label className="form-label">Channel ID<Input value={newChannel.channelId} onChange={(event) => setNewChannel((current) => ({ ...current, channelId: event.target.value }))} placeholder="UC…" required /></label><label className="form-label">Publishing account reference<Input value={newChannel.credentialReference} onChange={(event) => setNewChannel((current) => ({ ...current, credentialReference: event.target.value }))} placeholder="connection reference" required /></label><Button type="submit" variant="secondary" className="self-end"><Plus size={14} />Add profile</Button></form>
        </CardContent>
      </Card>

      <section className="integration-note"><ShieldCheck size={16} /><div><p className="text-xs font-semibold">Secure workflow connection</p><p className="mt-1 text-[11px] leading-5 text-muted-foreground">Publishing settings are shared securely with the workflow. Connection credentials and endpoints remain on the server.</p></div><ExternalLink size={14} className="ml-auto shrink-0 text-muted-foreground" /></section>
    </div>
  );
}