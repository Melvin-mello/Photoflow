import { useState } from "react";
import { Link } from "react-router-dom";
import { storageKey } from "@/config/brand";
import { Button } from "@/components/ui/button";
const KEY = storageKey("consent");
export function CookieBanner() {
  const [seen, setSeen] = useState(() => Boolean(localStorage.getItem(KEY)));
  if (seen) return null;
  return (
    <div role="region" aria-label="Storage notice" className="fixed inset-x-3 bottom-3 z-[90] mx-auto flex max-w-xl items-center gap-3 rounded-2xl border-[3px] border-line bg-surface p-4 shadow-lift">
      <p className="flex-1 text-sm font-semibold">We only use browser storage needed to run Lumorama. No ad or analytics trackers. <Link className="underline" to="/legal/cookies">Details</Link></p>
      <Button size="sm" onClick={() => { localStorage.setItem(KEY, "seen"); setSeen(true); }}>OK</Button>
    </div>
  );
}
