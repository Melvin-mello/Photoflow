import { Link } from "react-router-dom";
import { BRAND } from "@/config/brand";
import { cn } from "@/utils/cn";

export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      aria-hidden="true"
      focusable="false"
      style={{ display: "block", flexShrink: 0 }}
    >
      <g stroke="#111" strokeWidth="4.5" strokeLinejoin="round">
<rect x="10" y="12" width="102" height="102" rx="25" fill="#111"/>
<rect x="6" y="6" width="102" height="102" rx="25" fill="#a0e820"/>
<path fill="#111" stroke="none"
d="M21 24H38V75H57V91H21Z"/>
<path fill="#111" stroke="none"
d="M45 24H59L70 43 81 24H95V91H79V54L70 69 60 54V69H45Z"/>
<path stroke="#fff" strokeWidth="3.5"
strokeLinecap="round" d="M26 31V62"/>
</g>
    </svg>
  );
}

export function Logo({ className, to = "/" }: { className?: string; to?: string }) {
  return (
    <Link to={to} aria-label={`${BRAND.name} home`} className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="font-sans text-xl font-black tracking-[-0.065em] leading-none">{BRAND.name}</span>
    </Link>
  );
}
