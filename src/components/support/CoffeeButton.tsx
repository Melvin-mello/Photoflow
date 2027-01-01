import { useId, useRef, useState, type KeyboardEvent } from "react";
import { Coffee, X } from "lucide-react";
import "./coffee.css";

const PAGES = {
  KES: { link: "https://paystack.shop/pay/nqau311oa5", sign: "KSh", sums: [100, 250, 500, 1000], start: 250, full: 2000 },
  USD: { link: "https://paystack.shop/pay/xww6nr-r7m", sign: "US$", sums: [1, 3, 5, 10], start: 3, full: 20 },
};
type Currency = keyof typeof PAGES;
const localCurrency = (): Currency => (Intl.DateTimeFormat().resolvedOptions().timeZone === "Africa/Nairobi" ? "KES" : "USD");

export function CoffeeButton({ variant = "pill" }: { variant?: "pill" | "icon" | "card" }) {
  const uid = useId().replace(/\W/g, "");
  const ref = useRef<HTMLDialogElement>(null);
  const [currency, setCurrency] = useState<Currency>(localCurrency);
  const page = PAGES[currency];
  const [amount, setAmount] = useState(page.start);
  const pick = (c: Currency) => { setCurrency(c); setAmount(PAGES[c].start); };
  const [opened, setOpened] = useState(false);
  const level = Math.min(1, Math.sqrt(amount / page.full));
  const open = () => { setOpened(false); ref.current?.showModal(); };
  const close = () => ref.current?.close();
  const keep = (e: KeyboardEvent) => e.stopPropagation();
  return (
    <>
      <button type="button" className={`lr-coffee lr-coffee-${variant}`} onClick={open} aria-label="Buy Lumorama a coffee">
        <span className="lr-seal"><Coffee className="h-4 w-4" aria-hidden /></span>
        {variant === "pill" && <span className="hidden sm:inline">Buy me a coffee</span>}
        {variant === "card" && <span><strong>The Royal Pour</strong><small>Buy Lumorama a coffee. Entirely optional.</small></span>}
      </button>
      <dialog ref={ref} className="lr-pour" aria-label="Buy Lumorama a coffee" onKeyDown={keep} onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
        <div className="lr-velvet">
          <button type="button" className="lr-close" onClick={close} aria-label="Close"><X className="h-5 w-5" aria-hidden /></button>
          <h2>The Royal Pour</h2>
          <svg viewBox="0 0 160 140" className="lr-cup" role="img" aria-label={`Cup for ${page.sign} ${amount}`}>
            <defs>
              <linearGradient id={`g${uid}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff2b8" /><stop offset=".5" stopColor="#d4a53a" /><stop offset="1" stopColor="#8a6215" /></linearGradient>
              <clipPath id={`b${uid}`}><path d="M32 40h84v40a42 42 0 0 1-84 0Z" /></clipPath>
            </defs>
            <g clipPath={`url(#b${uid})`}><rect className="lr-brew" x="32" y="40" width="84" height="82" style={{ transform: `translateY(${82 * (1 - level)}px)` }} /></g>
            <path d="M32 40h84v40a42 42 0 0 1-84 0ZM116 52h8a16 16 0 0 1 0 32h-10M36 132h76" fill="none" stroke={`url(#g${uid})`} strokeWidth="5" strokeLinecap="round" />
            <path className="lr-steam" d="M58 30c-8-10 8-14 0-24M76 30c-8-10 8-14 0-24M94 30c-8-10 8-14 0-24" fill="none" stroke={`url(#g${uid})`} strokeWidth="2" strokeLinecap="round" />
          </svg>
          {opened ? (
            <div className="lr-letter">
              <p>Dear friend,</p>
              <p>Thank you for thinking of Lumorama. It is free to use, and your kindness helps me keep caring for it.</p>
              <p>With gratitude,<br />Melvin</p>
              <small>Lumorama can't see from here whether a payment was made. Finish it on Paystack's page.</small>
            </div>
          ) : (
            <>
              <div className="lr-sums" role="group" aria-label="Currency">{(Object.keys(PAGES) as Currency[]).map((c) => <button key={c} type="button" aria-pressed={currency === c} onClick={() => pick(c)}>{c}</button>)}</div>
              <hr style={{ margin: "12px 0", borderColor: "#8a6215" }} />
              <div className="lr-sums">{page.sums.map((n) => <button key={n} type="button" aria-pressed={amount === n} onClick={() => setAmount(n)}>{page.sign} {n}</button>)}</div>
              <label className="lr-own">Or your own amount ({currency})<input inputMode="numeric" value={amount || ""} onChange={(e) => setAmount(Number(e.target.value.replace(/\D/g, "").slice(0, 6)))} /></label>
              <a className="lr-go" href={page.link} target="_blank" rel="noopener noreferrer" onClick={() => setOpened(true)}>Continue to Paystack</a>
              <p className="lr-note">Enter {amount ? `${page.sign} ${amount}` : "your amount"} on Paystack's page. It is a one-time, voluntary tip.</p>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
