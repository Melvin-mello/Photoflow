import { useEffect, useRef, useState } from "react";
import { BRAND } from "@/config/brand";

export interface Peer { id: string; name: string; color: string; x: number; y: number; at: number }
const COLORS = ["#ff4f8b", "#00b894", "#0984e3", "#ffb703", "#8b73ff"];

/**
 * Mock real-time presence over BroadcastChannel (works across tabs of the same browser).
 * Swap for your websocket / CRDT provider via VITE_REALTIME_URL.
 */
export function useCollab(projectId: string | null, userName: string) {
  const [peers, setPeers] = useState<Record<string, Peer>>({});
  const chan = useRef<BroadcastChannel | null>(null);
  const me = useRef({ id: Math.random().toString(36).slice(2, 8), color: COLORS[Math.floor(Math.random() * COLORS.length)] });

  useEffect(() => {
    if (!projectId || typeof BroadcastChannel === "undefined") return;
    const ch = new BroadcastChannel(`${BRAND.storagePrefix}-collab-${projectId}`);
    chan.current = ch;
    ch.onmessage = (ev: MessageEvent<Peer | { leave: string }>) => {
      const m = ev.data;
      if ("leave" in m) setPeers((p) => { const n = { ...p }; delete n[m.leave]; return n; });
      else setPeers((p) => ({ ...p, [m.id]: { ...m, at: Date.now() } }));
    };
    const sweep = window.setInterval(() => setPeers((p) => Object.fromEntries(Object.entries(p).filter(([, v]) => Date.now() - v.at < 6000))), 2000);
    const id = me.current.id;
    return () => {
      ch.postMessage({ leave: id });
      ch.close();
      window.clearInterval(sweep);
      chan.current = null;
    };
  }, [projectId]);

  const last = useRef(0);
  const send = (x: number, y: number) => {
    const now = performance.now();
    if (now - last.current < 60) return;
    last.current = now;
    chan.current?.postMessage({ id: me.current.id, name: userName, color: me.current.color, x, y, at: 0 } satisfies Peer);
  };
  return { peers: Object.values(peers), send, me: me.current };
}
