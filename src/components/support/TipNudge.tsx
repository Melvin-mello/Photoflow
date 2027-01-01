import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { CoffeeButton } from "./CoffeeButton";
const OFF = "lumora.tips-off";
export function TipNudge() {
  const { pathname } = useLocation();
  const [show, setShow] = useState(false);
  const s = useRef({ count: 0, last: Date.now(), worked: false });
  const offer = useCallback((gap: number) => {
    const c = s.current;
    if (localStorage.getItem(OFF) || c.count >= 3 || Date.now() - c.last < gap) return;
    c.count += 1; c.last = Date.now(); setShow(true);
  }, []);
  useEffect(() => {
    let t = 0;
    const pause = () => { t = window.setTimeout(() => offer(s.current.count ? 120_000 : 0), 1500); };
    window.addEventListener("lr-pause", pause);
    return () => { window.clearTimeout(t); window.removeEventListener("lr-pause", pause); };
  }, [offer]);
  useEffect(() => {
    if (pathname.startsWith("/app/editor")) { s.current.worked = true; setShow(false); return; }
    if (!pathname.startsWith("/app")) { setShow(false); return; }
    offer(s.current.worked ? 60_000 : 300_000);
    s.current.worked = false;
    const t = window.setInterval(() => offer(420_000), 60_000);
    return () => window.clearInterval(t);
  }, [pathname, offer]);
  if (!show) return null;
  return (
    <aside aria-label="Support Lumorama" className="fixed bottom-20 right-3 z-40 w-[min(90vw,320px)] space-y-2 rounded-2xl border-2 border-line bg-surface p-3 shadow-lift">
      <p className="text-sm font-bold">Enjoying Lumorama? It is free. A coffee is welcome, never required.</p>
      <CoffeeButton variant="card" />
      <div className="flex justify-between text-xs font-bold underline">
        <button type="button" onClick={() => setShow(false)}>Not now</button>
        <button type="button" onClick={() => { localStorage.setItem(OFF, "1"); setShow(false); }}>Don't show again</button>
      </div>
    </aside>
  );
}
