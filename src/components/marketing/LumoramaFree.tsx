import { Link } from "react-router-dom";
import {
  ArrowUpRight, Check, Sparkles,
  Image as ImageIcon, Film, Layers,
} from "lucide-react";

const benefits = [
  "Photo editing and creative effects",
  "Video editing and timeline controls",
  "Layers, typography and design tools",
  "20 adjustable creative looks",
  "Interactive before-and-after previews",
  "Local editing assistant",
  "HD and Full HD WebM export on supported devices",
  "No subscription or credit card required",
];

export function LumoramaFree({
  compact = false,
}: {
  compact?: boolean;
}) {
  return (
    <div className="mx-auto w-full max-w-3xl">
      <div className={
        compact
          ? "lc-glass-price lc-glass-featured relative overflow-hidden rounded-3xl border-2 border-line p-5 shadow-lift sm:p-8"
          : "relative overflow-hidden rounded-3xl border-2 border-line bg-surface p-5 shadow-lift sm:p-8"
      }>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 rounded-full border-2 border-[#111] bg-[#a0e820] px-4 py-2 text-xs font-black uppercase tracking-wide text-[#111] shadow-[3px_3px_0_#111]">
            <Sparkles className="h-4 w-4" aria-hidden />
            Lumorama Free
          </div>

          <div className="flex items-center gap-2" aria-hidden>
            <span className="grid h-10 w-10 -rotate-6 place-items-center rounded-xl border-2 border-[#111] bg-[#ff4d9d] text-[#111]">
              <ImageIcon className="h-5 w-5"/>
            </span>
            <span className="grid h-10 w-10 rotate-6 place-items-center rounded-xl border-2 border-[#111] bg-[#7c5cff] text-white">
              <Film className="h-5 w-5"/>
            </span>
            <span className="grid h-10 w-10 place-items-center rounded-xl border-2 border-[#111] bg-[#ffca38] text-[#111]">
              <Layers className="h-5 w-5"/>
            </span>
          </div>
        </div>

        <div className="grid items-start gap-7 md:grid-cols-[0.8fr_1.2fr]">
          <div>
            <div className="font-display text-7xl leading-none tracking-tight sm:text-8xl">
              $0
            </div>

            <h3 className="mt-4 text-xl font-black leading-tight tracking-tight">
              One free plan.
            </h3>

            <p className="mt-3 text-sm leading-relaxed">
              Edit photos, create designs and bring videos
              to life without a subscription.
            </p>
          </div>

          <ul className="space-y-3">
            {benefits.map(item => (
              <li
                key={item}
                className="flex items-start gap-3 text-sm font-semibold leading-relaxed"
              >
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 border-[#111] bg-[#a0e820] text-[#111]">
                  <Check
                    className="h-3 w-3"
                    strokeWidth={3}
                    aria-hidden
                  />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-7 rounded-2xl border-2 border-[#111] bg-[#e7e0ff] p-4 text-[#111]">
          <div className="flex items-center gap-2 text-sm font-black">
            <Sparkles className="h-4 w-4" aria-hidden />
            Lumorama AI
          </div>

          <p className="mt-1 text-xs font-medium leading-relaxed">
            Local editing commands are available now.
            Cloud AI tools are coming with daily usage limits.
          </p>
        </div>

        <Link
          to="/signup"
          className="mt-6 flex min-h-14 w-full items-center justify-center gap-3 rounded-2xl border-2 border-[#111] bg-[#a0e820] px-5 py-4 text-center text-sm font-black uppercase tracking-wide text-[#111] shadow-[4px_4px_0_#111] transition-transform hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-[#7c5cff] active:translate-y-0.5 motion-reduce:transform-none"
        >
          Start creating free
          <ArrowUpRight className="h-5 w-5" aria-hidden />
        </Link>

        <p className="mt-5 text-center text-xs font-semibold">
          No payments. No subscriptions. No credit card.
        </p>
      </div>
    </div>
  );
}
