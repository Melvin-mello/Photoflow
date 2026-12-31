import { supabase } from "@/lib/supabase";
import { useEffect, useState, type ReactNode } from "react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle2, MailCheck, XCircle } from "lucide-react";
import { BRAND } from "@/config/brand";
import { adapters } from "@/lib/adapters";
import type { OAuthProvider } from "@/lib/adapters/types";
import { useAuth } from "@/context/AuthContext";
import { useSeo } from "@/hooks/useSeo";
import { Logo } from "@/components/Logo";
import { Button, ButtonLink } from "@/components/ui/button";
import { Checkbox, Input } from "@/components/ui/form";
import { Card } from "@/components/ui/misc";

export function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <h1 className="font-display text-[clamp(28px,5vw,44px)] font-normal uppercase leading-[1.15] tracking-[-1px]">{title}</h1>
          {subtitle && <p className="mt-2 font-semibold leading-[1.6] text-muted">{subtitle}</p>}
          <div className="mt-8">{children}</div>
          {footer && <p className="mt-8 text-center text-sm font-semibold leading-[1.6] text-muted">{footer}</p>}
        </div>
      </div>
      <div className="ui-auth-surface relative hidden items-center justify-center overflow-hidden p-12 lg:flex" aria-hidden>
        <div className="absolute -left-20 top-10 h-72 w-72 rounded-full border-[3px] border-ref-ink bg-ref-pink shadow-lift" />
        <div className="relative max-w-md"><p className="font-display text-[clamp(28px,5vw,44px)] font-normal uppercase leading-[1.15] tracking-[-1px]">Make every photo feel finished.</p><div className="mt-10 grid grid-cols-3 gap-3">{[11, 22, 33, 44, 55, 66].map((s) => <img key={s} src={`https://picsum.photos/seed/auth${s}/200/260`} alt="" className="aspect-[3/4] rounded-2xl border-[3px] border-ref-ink object-cover shadow-lift" loading="lazy" />)}</div></div>
      </div>
    </div>
  );
}

const GLYPH: Record<OAuthProvider, string> = { google: "G", apple: "", facebook: "f" };
export function SocialButtons({ onDone }: { onDone: () => void }) {
  const { oauth } = useAuth();
  const [busy, setBusy] = useState<OAuthProvider | null>(null);
  return (
    <div className="space-y-2.5">
      {(["google"] as OAuthProvider[]).map((p) => (
        <Button key={p} variant="outline" className="w-full" loading={busy === p} onClick={async () => { setBusy(p); await oauth(p); onDone(); }}>
          <span aria-hidden className="w-5 font-extrabold">{GLYPH[p]}</span>Continue with {p[0].toUpperCase() + p.slice(1)}
        </Button>
      ))}
      <div className="flex items-center gap-3 py-2 text-xs font-extrabold uppercase tracking-[1px] text-fg"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>
    </div>
  );
}

const pw = z.string().min(8, "Use at least 8 characters").regex(/[A-Za-z]/, "Include a letter").regex(/\d/, "Include a number");

const loginSchema = z.object({ email: z.string().trim().email("Enter a valid email"), password: z.string().min(1, "Enter your password") });
export function Login() {
  useSeo({ title: "Log in", path: "login", noindex: true });
  const { signIn, user } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const from = (loc.state as { from?: string } | null)?.from ?? "/app";
  const [err, setErr] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) });
  if (user) return <Navigate to={from} replace />;
  return (
    <AuthShell title="Welcome back" subtitle={`Log in to continue creating in ${BRAND.name}.`} footer={<>New here? <Link to="/signup" className="font-extrabold text-brand-text underline decoration-ref-purple decoration-[3px] underline-offset-[5px]">Create an account</Link></>}>
      <SocialButtons onDone={() => nav(from)} />
      <form noValidate className="space-y-4" onSubmit={handleSubmit(async (v) => { try { await signIn(v.email, v.password); nav(from); } catch (e) { setErr(e instanceof Error ? e.message : "Could not log in"); } })}>
        <Input label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
        <Input label="Password" type="password" autoComplete="current-password" error={errors.password?.message} {...register("password")} />
        {err && <p role="alert" className="text-sm font-bold leading-[1.5] text-danger">{err}</p>}
        <div className="flex justify-end"><Link to="/forgot-password" className="text-sm font-extrabold text-brand-text underline decoration-ref-purple decoration-[3px] underline-offset-[5px]">Forgot password?</Link></div>
        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>Log in</Button>
      </form>
    </AuthShell>
  );
}

const signupSchema = z.object({ name: z.string().trim().min(2, "Enter your name").max(80).transform((s) => s.replace(/[<>]/g, "")), email: z.string().trim().email("Enter a valid email"), password: pw, terms: z.literal(true, { error: "Please accept the terms" }) });
export function Signup() {
  useSeo({ title: "Sign up", path: "signup", noindex: true });
  const { signUp, user } = useAuth();
  const nav = useNavigate();
  const [err, setErr] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.input<typeof signupSchema>, unknown, z.output<typeof signupSchema>>({ resolver: zodResolver(signupSchema) });
  if (user) return <Navigate to="/app" replace />;
  return (
    <AuthShell title="Create your free account" subtitle="No credit card. Start editing in seconds." footer={<>Already have an account? <Link to="/login" className="font-extrabold text-brand-text underline decoration-ref-purple decoration-[3px] underline-offset-[5px]">Log in</Link></>}>
      <SocialButtons onDone={() => nav("/onboarding")} />
      <form noValidate className="space-y-4" onSubmit={handleSubmit(async (v) => { try { await signUp(v.name, v.email, v.password); nav("/onboarding"); } catch (e) { if (e instanceof Error && e.message.startsWith("Check your email")) { nav(`/verify-email?email=${encodeURIComponent(v.email)}`); return; } setErr(e instanceof Error ? e.message : "Could not sign up"); } })}>
        <Input label="Full name" autoComplete="name" error={errors.name?.message} {...register("name")} />
        <Input label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
        <Input label="Password" type="password" autoComplete="new-password" hint="8+ characters with a letter and a number" error={errors.password?.message} {...register("password")} />
        <div><Checkbox label={<>I agree to the <Link to="/legal/terms" className="font-extrabold text-brand-text underline decoration-ref-purple decoration-[3px] underline-offset-[5px]">Terms</Link> and <Link to="/legal/privacy" className="font-extrabold text-brand-text underline decoration-ref-purple decoration-[3px] underline-offset-[5px]">Privacy Policy</Link></>} {...register("terms")} />{errors.terms && <p role="alert" className="mt-1 text-xs font-bold leading-[1.5] text-danger">{errors.terms.message}</p>}</div>
        {err && <p role="alert" className="text-sm font-bold leading-[1.5] text-danger">{err}</p>}
        <Button type="submit" size="lg" className="w-full" loading={isSubmitting} variant="gradient">Create account</Button>
      </form>
    </AuthShell>
  );
}

const emailSchema = z.object({ email: z.string().trim().email("Enter a valid email") });
export function ForgotPassword() {
  useSeo({ title: "Forgot password", path: "forgot-password", noindex: true });
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof emailSchema>>({ resolver: zodResolver(emailSchema) });
  return (
    <AuthShell title="Reset your password" subtitle="Enter your email and we'll send you a reset link." footer={<Link to="/login" className="font-extrabold text-brand-text underline decoration-ref-purple decoration-[3px] underline-offset-[5px]">Back to log in</Link>}>
      {sent ? (
        <div role="status" className="ui-cta-surface p-5 text-center"><MailCheck className="mx-auto mb-2 h-8 w-8 text-current" aria-hidden /><p className="font-display font-normal uppercase leading-[1.15] tracking-[-1px]">Check your inbox</p><p className="mt-1 text-sm font-semibold leading-[1.6] text-current">If an account exists, a link is on its way. (Demo: <Link className="font-extrabold underline decoration-ref-purple decoration-[3px] underline-offset-[5px]" to="/reset-password?token=demo-token">open the reset page</Link>.)</p></div>
      ) : (
        <form noValidate className="space-y-4" onSubmit={handleSubmit(async (v) => { await adapters.auth.requestPasswordReset(v.email); setSent(true); })}>
          <Input label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
          <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>Send reset link</Button>
        </form>
      )}
    </AuthShell>
  );
}

const resetSchema = z.object({ password: pw, confirm: z.string() }).refine((d) => d.password === d.confirm, { path: ["confirm"], message: "Passwords don't match" });
export function ResetPassword() {
  useSeo({ title: "Choose a new password", path: "reset-password", noindex: true });
  const [params] = useSearchParams();
  const [done, setDone] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof resetSchema>>({ resolver: zodResolver(resetSchema) });
  return (
    <AuthShell title="Choose a new password" subtitle="Make it something you haven't used before.">
      {done ? (
        <div role="status" className="ui-cta-surface p-5 text-center"><CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-current" aria-hidden /><p className="font-display font-normal uppercase leading-[1.15] tracking-[-1px]">Password updated</p><ButtonLink to="/login" className="mt-4">Log in</ButtonLink></div>
      ) : (
        <form noValidate className="space-y-4" onSubmit={handleSubmit(async (v) => { try { await adapters.auth.resetPassword(params.get("token") ?? "", v.password); setDone(true); } catch (e) { setErr(e instanceof Error ? e.message : "Could not reset password"); } })}>
          <Input label="New password" type="password" autoComplete="new-password" error={errors.password?.message} {...register("password")} />
          <Input label="Confirm password" type="password" autoComplete="new-password" error={errors.confirm?.message} {...register("confirm")} />
          {err && <p role="alert" className="text-sm font-bold leading-[1.5] text-danger">{err}</p>}
          <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>Update password</Button>
        </form>
      )}
    </AuthShell>
  );
}

export function VerifyEmail() {
  useSeo({ title: "Verify your email", path: "verify-email", noindex: true });
  const [params] = useSearchParams();
  const token = params.get("token");
  const { refresh } = useAuth();
  const [state, setState] = useState<"idle" | "working" | "ok" | "error">(token ? "working" : "idle");
  const [msg, setMsg] = useState("");
  const [sent, setSent] = useState(false);
  useEffect(() => {
    if (!token) return;
    adapters.auth.verifyEmail(token).then(() => { setState("ok"); return refresh(); }).catch((e: unknown) => { setMsg(e instanceof Error ? e.message : "Verification failed"); setState("error"); });
  }, [token, refresh]);
  const email = params.get("email");
  if (!token && email) return <CheckInbox email={email} />;
  return (
    <AuthShell title={state === "ok" ? "Email verified" : state === "error" ? "Verification failed" : "Verify your email"}>
      <Card className="p-6 text-center font-semibold leading-[1.6]">
        {state === "working" && <p role="status">Verifying…</p>}
        {state === "ok" && <><CheckCircle2 className="mx-auto mb-2 h-10 w-10 text-success" aria-hidden /><p>You're all set.</p><ButtonLink to="/app" className="mt-4">Continue to the app</ButtonLink></>}
        {state === "error" && <><XCircle className="mx-auto mb-2 h-10 w-10 text-danger" aria-hidden /><p role="alert" className="font-bold leading-[1.5] text-danger">{msg}</p></>}
        {state !== "working" && state !== "ok" && (
          <><MailCheck className="mx-auto mb-2 h-10 w-10 text-brand-text" aria-hidden /><p className="text-sm font-semibold leading-[1.6] text-fg">We sent a verification link to your email. Click it to finish setting up.</p>
            <div className="mt-4 flex flex-col gap-2"><Button variant="outline" onClick={async () => { await adapters.auth.resendVerification(); setSent(true); }}>{sent ? "Sent — check your inbox" : "Resend email"}</Button><ButtonLink to="/verify-email?token=demo-token" variant="ghost">Demo: simulate clicking the link</ButtonLink></div></>
        )}
      </Card>
    </AuthShell>
  );
}

function CheckInbox({ email }: { email: string }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const resend = async () => {
    setBusy(true);
    setNote("");
    try {
      const { error } = await supabase.auth.resend({ type: "signup", email, options: { emailRedirectTo: window.location.origin + window.location.pathname } });
      setNote(error ? error.message : "Request sent. Check your inbox and spam folder.");
    } catch {
      setNote("Could not resend. Check your connection and try again.");
    }
    setBusy(false);
  };
  return (
    <AuthShell title="Confirm your email">
      <Card className="p-6 text-center font-semibold leading-[1.6]">
        <MailCheck className="mx-auto mb-2 h-10 w-10 text-brand-text" aria-hidden />
        <p>We sent a confirmation link to <strong className="break-all">{email}</strong>.</p>
        <p className="mt-2 text-sm">Open it in this browser to go to your dashboard. Check spam too. Already have an account? Just log in.</p>
        <button type="button" onClick={resend} disabled={busy} className="mt-4 w-full rounded-xl border-[3px] border-current px-4 py-3 font-extrabold disabled:opacity-50">{busy ? "Sending…" : "Resend email"}</button>
        {note && <p role="status" className="mt-3 text-sm">{note}</p>}
        <ButtonLink to="/login" className="mt-4">Go to log in</ButtonLink>
      </Card>
    </AuthShell>
  );
}
