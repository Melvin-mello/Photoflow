import { Link } from "react-router-dom";
import { BRAND } from "@/config/brand";
import { cn } from "@/utils/cn";

export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <defs>
        <linearGradient id="lm-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5b3df5" />
          <stop offset="0.6" stopColor="#b13fe0" />
          <stop offset="1" stopColor="#ff4f8b" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#lm-g)" />
      <circle cx="16" cy="16" r="6.2" fill="none" stroke="#fff" strokeWidth="3" />
      <circle cx="23" cy="9" r="2" fill="#fff" />
    </svg>
  );
}

export function Logo({ className, to = "/" }: { className?: string; to?: string }) {
  return (
    <Link to={to} aria-label={`${BRAND.name} home`} className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="font-display text-xl font-extrabold tracking-tight">{BRAND.name}</span>
    </Link>
  );
}
