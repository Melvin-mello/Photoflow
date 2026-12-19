import { useId, useState, type HTMLAttributes, type ReactNode } from "react";
import { ChevronDown, type LucideIcon } from "lucide-react";
import { cn } from "@/utils/cn";

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-2xl border-[3px] border-line bg-surface shadow-soft", className)} {...rest} />;
}

type BadgeTone = "brand" | "neutral" | "success" | "warning" | "danger";
const tones: Record<BadgeTone, string> = {
  brand: "bg-brand text-brand-fg",
  neutral: "bg-ref-bg text-ref-ink",
  success: "bg-ref-green text-ref-ink",
  warning: "bg-ref-yellow text-ref-ink",
  danger: "bg-ref-dark text-ref-pink",
};
export function Badge({ tone = "brand", className, ...rest }: HTMLAttributes<HTMLSpanElement> & { tone?: BadgeTone }) {
  return <span className={cn("inline-flex items-center gap-1 rounded-full border-2 border-ref-ink px-2.5 py-0.5 text-xs font-extrabold tracking-[0.5px]", tones[tone], className)} {...rest} />;
}

export function Avatar({ src, name, size = 36 }: { src?: string; name: string; size?: number }) {
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return src ? (
    <img src={src} alt={name} width={size} height={size} loading="lazy" className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  ) : (
    <span
      role="img"
      aria-label={name}
      className="inline-flex shrink-0 items-center justify-center rounded-full border-2 border-ref-ink bg-ref-yellow text-xs font-extrabold text-ref-ink"
      style={{ width: size, height: size }}
    >
      {initials}
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-xl bg-surface-2", className)} />;
}

export function EmptyState({ icon: Icon, title, body, action }: { icon: LucideIcon; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-3xl border-2 border-dashed border-line px-6 py-14 text-center">
      <span className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-ref-ink bg-ref-green text-ref-ink shadow-soft">
        <Icon className="h-7 w-7" aria-hidden />
      </span>
      <h3 className="font-sans text-xl font-extrabold leading-tight tracking-normal">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Progress({ value, label }: { value: number; label: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} className="h-2 w-full overflow-hidden rounded-full bg-surface-2 ring-1 ring-line">
      <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}

interface TabsProps<T extends string> {
  tabs: readonly { id: T; label: string; icon?: ReactNode }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  className?: string;
  size?: "sm" | "md";
}

export function Tabs<T extends string>({ tabs, value, onChange, label, className, size = "md" }: TabsProps<T>) {
  return (
    <div role="tablist" aria-label={label} className={cn("no-scrollbar inline-flex max-w-full gap-1 overflow-x-auto rounded-full border-2 border-line bg-surface p-1", className)}>
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          type="button"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={cn(
            "inline-flex shrink-0 items-center gap-1.5 rounded-full font-extrabold transition-colors",
            size === "sm" ? "px-3 py-1 text-xs" : "px-4 py-2 text-sm",
            value === t.id ? "bg-ref-green text-ref-ink ring-2 ring-ref-ink" : "text-fg hover:bg-ref-yellow hover:text-ref-ink",
          )}
        >
          {t.icon}
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function Accordion({ items }: { items: readonly { q: string; a: ReactNode }[] }) {
  const [open, setOpen] = useState<number | null>(0);
  const base = useId();
  return (
    <div className="divide-y-2 divide-line rounded-2xl border-[3px] border-line bg-surface shadow-soft">
      {items.map((it, i) => {
        const isOpen = open === i;
        return (
          <div key={it.q}>
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`${base}-${i}`}
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-sans text-base font-extrabold tracking-normal"
              >
                {it.q}
                <ChevronDown className={cn("h-5 w-5 shrink-0 text-muted transition", isOpen && "rotate-180")} aria-hidden />
              </button>
            </h3>
            {isOpen && (
              <div id={`${base}-${i}`} role="region" className="px-5 pb-5 text-sm leading-relaxed text-muted">
                {it.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function SectionHeading({ eyebrow, title, body, center = true }: { eyebrow?: string; title: ReactNode; body?: string; center?: boolean }) {
  return (
    <div className={cn("mb-10 max-w-2xl", center && "mx-auto text-center")}>
      {eyebrow && <p className="mb-2 text-sm font-extrabold uppercase tracking-[1px] text-brand-text">{eyebrow}</p>}
      <h2 className="font-display text-[length:var(--ui-section-size)] font-normal uppercase leading-[1.1] tracking-[-1px]">{title}</h2>
      {body && <p className="mt-3 text-[length:var(--ui-copy-size)] leading-[1.6] text-fg">{body}</p>}
    </div>
  );
}

export function Stat({ label, value, delta }: { label: string; value: string; delta?: string }) {
  return (
    <Card className="p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 font-display text-3xl font-normal leading-[1.1] tracking-[-1px]">{value}</p>
      {delta && <p className={cn("mt-1 text-xs font-semibold", delta.startsWith("-") ? "text-danger" : "text-success")}>{delta} vs last month</p>}
    </Card>
  );
}
