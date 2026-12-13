"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Activity, ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const response = await fetch("/api/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password }) });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        const message = typeof result?.error === "string"
          ? result.error
          : `Unable to sign in (HTTP ${response.status}). Check the server configuration.`;
        throw new Error(message);
      }
      if (result?.user?.role !== "EDITOR" && result?.user?.role !== "ADMIN") {
        throw new Error("The server returned an invalid login response.");
      }
      toast.success("Welcome back", { description: "Your studio is ready." });
      router.replace(result.user.role === "EDITOR" ? "/approvals" : "/dashboard");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to sign in.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="login-page min-h-screen lg:grid lg:grid-cols-[minmax(390px,0.82fr)_1.18fr]">
      <section className="login-form-pane flex min-h-screen flex-col px-6 py-7 sm:px-12 lg:px-[clamp(48px,8vw,128px)]">
        <a href="/login" className="flex items-center gap-3" aria-label="Studio Relay sign in"><span className="brand-mark"><Activity size={17} /></span><span className="text-sm font-bold">Studio Relay</span></a>
        <div className="my-auto w-full max-w-[390px] py-12">
          <p className="eyebrow mb-4"><span className="eyebrow-rule" />PRIVATE CREATOR WORKSPACE</p>
          <h1 className="font-display text-[40px] leading-[1.05] sm:text-[46px]">A clear view of<br />what goes live.</h1>
          <p className="mt-4 max-w-[340px] text-sm leading-6 text-muted-foreground">Sign in to review, refine, and move your publishing pipeline forward.</p>
          <form onSubmit={submit} className="mt-9 space-y-5">
            <label className="form-label">Work email<span className="input-icon"><Mail size={15} /><Input type="email" autoComplete="username" placeholder="you@studio.com" value={email} onChange={(event) => setEmail(event.target.value)} required /></span></label>
            <label className="form-label">Password<span className="input-icon"><LockKeyhole size={15} /><Input type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Enter your password" value={password} onChange={(event) => setPassword(event.target.value)} required /><button type="button" className="password-toggle" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={15} /> : <Eye size={15} />}</button></span></label>
            <Button type="submit" className="w-full" disabled={submitting}>{submitting ? "Opening studio…" : "Sign in to studio"}<ArrowRight size={16} /></Button>
          </form>
          <div className="mt-7 flex items-start gap-2.5 border-t border-border pt-5 text-xs leading-5 text-muted-foreground"><ShieldCheck size={15} className="mt-0.5 shrink-0 text-primary" /><span>Protected workspace. Access is assigned by your studio administrator.</span></div>
        </div>
        <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.1em] text-muted-foreground"><span>© Studio Relay</span><span>Secure sign-in</span></div>
      </section>
      <aside className="login-editorial hidden min-h-screen flex-col justify-between p-10 lg:flex xl:p-14">
        <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.12em] text-white/65"><span>Publishing desk / 01</span><span>Operations, in focus</span></div>
        <div className="login-feature">
          <div className="login-art" aria-label="Editorial preview of a creator's video thumbnail workspace">
            <div className="art-topline"><span>STUDIO RELAY</span><span>FRAME 08 / 14</span></div>
            <div className="art-scene"><div className="art-sun" /><div className="art-horizon" /><div className="art-person"><span /></div><div className="art-copy"><span>THE WORK</span><strong>BEHIND<br />THE FRAME</strong><small>FIELD NOTES · EP 08</small></div></div>
            <div className="art-controls"><span>PREVIEW</span><span>1280 × 720</span><span>SAFE ZONE &nbsp; ○</span></div>
          </div>
          <div className="mt-7 flex items-end justify-between gap-6 text-white"><div><p className="eyebrow eyebrow-light mb-3"><span className="eyebrow-rule" />FROM DRAFT TO PREMIERE</p><p className="font-display max-w-[480px] text-[32px] leading-[1.08] xl:text-[40px]">The right work, in the right hands, at the right moment.</p></div><div className="hidden border-l border-white/20 pl-5 text-xs leading-5 text-white/60 xl:block">Review with context.<br />Publish with confidence.</div></div>
        </div>
        <div className="flex items-center justify-between text-[10px] text-white/55"><span>Creator operations & AI publishing</span><span>Private by design</span></div>
      </aside>
    </main>
  );
}