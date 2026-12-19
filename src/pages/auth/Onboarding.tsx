import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { adapters } from "@/lib/adapters";
import { useAuth } from "@/context/AuthContext";
import { useSeo } from "@/hooks/useSeo";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/misc";
import { cn } from "@/utils/cn";

const STEPS = [
  { key: "goals" as const, title: "What do you want to create?", body: "Pick all that apply — we'll tailor your templates.", options: ["Social posts", "Stories & Reels", "Photo edits", "Collages", "Thumbnails", "Marketing for my business", "Prints & invitations", "Video clips"] },
  { key: "platforms" as const, title: "Where do you post?", body: "We'll preset the right sizes for you.", options: ["Instagram", "TikTok", "YouTube", "Pinterest", "Facebook", "LinkedIn", "X", "Snapchat", "WhatsApp"] },
  { key: "styles" as const, title: "What's your style?", body: "This helps us suggest filters and templates.", options: ["Minimal", "Bold & colourful", "Film & vintage", "Soft & airy", "Dark & moody", "Playful", "Elegant", "Editorial"] },
];

export default function Onboarding() {
  useSeo({ title: "Welcome", path: "onboarding", noindex: true });
  const { user, refresh } = useAuth();
  const nav = useNavigate();
  const [step, setStep] = useState(0);
  const [sel, setSel] = useState<Record<"goals" | "platforms" | "styles", string[]>>({ goals: [], platforms: [], styles: [] });
  const [busy, setBusy] = useState(false);
  const cur = STEPS[step];
  const toggle = (o: string) => setSel((s) => ({ ...s, [cur.key]: s[cur.key].includes(o) ? s[cur.key].filter((x) => x !== o) : [...s[cur.key], o] }));
  const finish = async () => {
    if (!user) return;
    setBusy(true);
    await adapters.users.update(user.id, { onboarding: { ...sel, completed: true } });
    await refresh();
    nav("/app");
  };
  return (
    <div className="mx-auto flex min-h-screen max-w-2xl flex-col px-6 py-8">
      <div className="flex items-center justify-between"><Logo /><button className="text-sm font-extrabold uppercase tracking-[1px] text-fg underline decoration-ref-purple decoration-[3px] underline-offset-[5px] hover:text-brand-text" onClick={finish}>Skip</button></div>
      <div className="my-auto py-10">
        <p className="mb-2 text-xs font-extrabold uppercase tracking-[1px] text-fg">Step {step + 1} of {STEPS.length}</p>
        <Progress value={((step + 1) / STEPS.length) * 100} label="Onboarding progress" />
        <h1 className="mt-8 font-display text-[clamp(28px,5vw,44px)] font-normal uppercase leading-[1.15] tracking-[-1px]">{cur.title}</h1>
        <p className="mt-2 font-semibold leading-[1.6] text-muted">{cur.body}</p>
        <div role="group" aria-label={cur.title} className="mt-8 flex flex-wrap gap-3">
          {cur.options.map((o) => <button key={o} type="button" aria-pressed={sel[cur.key].includes(o)} onClick={() => toggle(o)} className={cn("rounded-full border-[3px] border-line px-5 py-3 text-sm font-extrabold uppercase tracking-[0.8px] shadow-soft transition duration-[180ms]", sel[cur.key].includes(o) ? "bg-brand text-brand-fg" : "bg-surface text-fg hover:bg-ref-green hover:text-ref-ink")}>{o}</button>)}
        </div>
        <div className="mt-10 flex justify-between">
          <Button variant="ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</Button>
          {step < STEPS.length - 1 ? <Button size="lg" onClick={() => setStep(step + 1)}>Continue</Button> : <Button size="lg" variant="gradient" loading={busy} onClick={finish}>Start creating</Button>}
        </div>
      </div>
    </div>
  );
}
