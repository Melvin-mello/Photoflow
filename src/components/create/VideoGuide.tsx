type Shot = { action: string; size: string; move: string };
type Q = { key?: string; shot?: number; title: string; help: string; options?: string[]; multi?: number; ideas?: string[]; must?: boolean };
type Props = {
  form: { shots: Shot[] } & Record<string, unknown>;
  apply: (v: Record<string, unknown>) => void;
  options: Record<string, string[] | undefined>;
  sizes: string[]; moves: string[]; at: number; setAt: (n: number) => void;
  prompt: string; onDone: () => void; onPro: () => void;
};

const DEFAULTS: Shot[] = [
  { action: "", size: "Wide shot", move: "Slow push in" },
  { action: "", size: "Medium shot", move: "Tracking follow" },
  { action: "", size: "Close-up", move: "Pull back reveal" },
];
const SWATCH: Record<string, string> = {
  Photorealistic: "#3a6073,#b7c9d6", "Cinematic film": "#0f2027,#d17b30", Documentary: "#4b5d3a,#c2b280", Commercial: "#ff4f8b,#ffd166",
  "3D animation": "#5b3df5,#00d4ff", Anime: "#ff6ec7,#7afcff", Claymation: "#c8553d,#f2d0a4", "Vintage 16mm": "#6b4423,#e0c097", "Music video": "#240046,#f72585",
  "Golden hour": "#ffb347,#ff4f8b", "Soft daylight": "#a8d8ff,#fff4c2", "Neon night": "#00f5d4,#f72585", "Moody low-key": "#0b0818,#5b2a86",
  Studio: "#d9d9d9,#6c6c7a", Candlelight: "#ff9e2c,#3b1206", Overcast: "#9aa7b8,#4b5870", "Backlit silhouette": "#ffd6a5,#14102b",
  "Teal and orange": "#0f8b8d,#ff8c42", "Warm earth": "#7f5539,#ddb892", "Cool blue": "#03045e,#90e0ef", "Royal purple and pink": "#5b3df5,#ff4f8b",
  "Black and gold": "#17130b,#d4a53a", Pastel: "#b8c0ff,#ffc8dd", "Black and white": "#111111,#eeeeee",
};

const QUESTIONS: Q[] = [
  { key: "vision", title: "What do you see in your head?", help: "Describe it freely, as if telling a friend. Tip: your keyboard's microphone lets you speak it." },
  { key: "purpose", title: "What is this video for?", help: "It shapes the energy of the whole film.", options: ["An advert", "A social media post", "A short story", "A music video", "An explainer", "A celebration or memory"] },
  { key: "subject", title: "Who or what is the star?", help: "Person, animal, product or place. Say how many.", must: true },
  { key: "look", title: "What do they look like, exactly?", help: "Age, face, hair, clothes, colours, size, materials. This keeps them the same in every shot.", ideas: ["short natural hair", "warm smile", "elegant outfit", "weathered and well used", "glossy new finish"] },
  { key: "extras", title: "Who or what else is there?", help: "Other people, animals and important objects.", ideas: ["a cheering crowd", "a loyal dog", "a vintage car", "nobody else"] },
  { key: "setting", title: "Where and when does it happen?", help: "Place, time of day, weather, season.", ideas: ["at sunrise", "at night", "light rain", "morning mist", "busy city street", "open countryside"] },
  { key: "feeling", title: "How should it make people feel?", help: "Pick up to three.", multi: 3, options: ["Joyful", "Epic", "Calm", "Nostalgic", "Romantic", "Mysterious", "Inspiring", "Funny", "Tense", "Luxurious"] },
  { shot: 0, title: "How does it begin?", help: "The very first thing we see and what moves." },
  { shot: 1, title: "What happens next?", help: "The main action. Skip for a single simple shot." },
  { shot: 2, title: "How does it end?", help: "The last image people will remember." },
  { key: "style", title: "Which look feels right?", help: "Tap a card.", options: [] },
  { key: "light", title: "How is it lit?", help: "Light sets the mood.", options: [] },
  { key: "colour", title: "Which colours?", help: "The overall colour grade.", options: [] },
  { key: "lens", title: "How close should the world feel?", help: "24mm is wide and grand. 85mm flatters faces. Macro shows tiny detail.", options: [] },
  { key: "pace", title: "How fast does it move?", help: "Pick one.", options: [] },
  { key: "sound", title: "What do we hear?", help: "Music, voices and sound effects.", ideas: ["soft piano", "deep drums", "upbeat afrobeat", "birdsong", "city noise", "complete silence"] },
  { key: "dialogue", title: "Does anyone speak?", help: "Write the exact words, and keep them short. Skip if nobody speaks." },
  { key: "onscreen", title: "Any words on screen?", help: "Exact spelling. Video models often get text wrong, so you can also add it later in the editor." },
  { key: "must", title: "What must be exactly right?", help: "The one detail that would ruin it if missed." },
  { key: "avoid", title: "What should never appear?", help: "Keep or change these.", ideas: ["text", "logos", "extra people", "camera shake"] },
  { key: "length", title: "How long?", help: "Shorter clips usually hold together better.", options: [], must: true },
  { key: "ratio", title: "Which screen shape?", help: "16:9 for YouTube, 9:16 for TikTok and Reels.", options: [], must: true },
];
const SHORT = (q: Q) => (q.shot !== undefined ? ["Opening", "Middle", "Ending"][q.shot] : (q.key ?? ""));

export function VideoGuide({ form, apply, options, sizes, moves, at, setAt, prompt, onDone, onPro }: Props) {
  const value = (q: Q) => (q.shot !== undefined ? form.shots[q.shot]?.action ?? "" : String(form[q.key ?? ""] ?? ""));
  const ready = String(form.subject || form.vision || "").trim().length >= 5;
  const setShot = (i: number, v: Partial<Shot>) => {
    const shots = [...form.shots];
    while (shots.length <= i) shots.push({ ...DEFAULTS[shots.length] });
    shots[i] = { ...shots[i], ...v };
    apply({ shots });
  };

  if (at >= QUESTIONS.length) {
    return (
      <div>
        <h3 className="cwa-q font-display">Is this your vision?</h3>
        <p className="text-sm opacity-70">Tap anything to change it.</p>
        <ul className="mt-3">
          {QUESTIONS.map((q, i) => (
            <li key={q.title}>
              <button type="button" className="cwa-review" onClick={() => setAt(i)}>
                <b>{SHORT(q)}</b><span>{value(q) || "not set"}</span>
              </button>
            </li>
          ))}
        </ul>
        <label className="mt-4 block text-sm font-semibold">Your master prompt
          <textarea readOnly rows={8} className="cwa-input" value={prompt} />
        </label>
        {!ready && <p className="mt-2 text-sm">Describe your vision or the star first.</p>}
        <div className="mt-4 flex flex-wrap justify-between gap-3">
          <button type="button" className="cwa-btn" onClick={onPro}>Fine-tune everything</button>
          <button type="button" className="cwa-btn cwa-go" disabled={!ready} onClick={onDone}>Yes, send it</button>
        </div>
      </div>
    );
  }

  const q = QUESTIONS[at];
  const key = q.key ?? "";
  const current = value(q);
  const chosen = current.split(", ").filter(Boolean);
  const choices = q.options && (q.options.length ? q.options : options[key] ?? []);
  const shot = q.shot !== undefined ? form.shots[q.shot] ?? DEFAULTS[q.shot] : null;
  const choose = (o: string) => {
    if (q.multi) apply({ [key]: (chosen.includes(o) ? chosen.filter((x) => x !== o) : [...chosen, o].slice(-q.multi)).join(", ") });
    else apply({ [key]: current === o && !q.must ? "" : o });
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-3 text-xs font-bold uppercase tracking-widest">
        <span className="opacity-70">Question {at + 1} of {QUESTIONS.length}</span>
        <button type="button" className="underline" onClick={onPro}>Pro mode</button>
      </div>
      <div className="cwa-meter cwa-track"><span style={{ width: `${((at + 1) / QUESTIONS.length) * 100}%` }} /></div>
      <div key={at} className="cwa-ask">
        <h3 className="cwa-q font-display">{q.title}</h3>
        <p className="text-sm opacity-70">{q.help}</p>
        {choices ? (
          <div className="cwa-cards">
            {choices.map((o) => (
              <button key={o} type="button" className="cwa-card" aria-pressed={chosen.includes(o)} onClick={() => choose(o)}>
                {SWATCH[o] && <i style={{ background: `linear-gradient(135deg,${SWATCH[o]})` }} />}{o}
              </button>
            ))}
          </div>
        ) : (
          <textarea rows={q.key === "vision" ? 6 : 3} maxLength={q.key === "vision" ? 900 : 400} aria-label={q.title} className="cwa-input mt-3" value={current}
            onChange={(e) => (q.shot !== undefined ? setShot(q.shot, { action: e.target.value }) : apply({ [key]: e.target.value }))} />
        )}
        {q.ideas && (
          <div className="mt-3 flex flex-wrap gap-2">
            {q.ideas.map((o) => <button key={o} type="button" className="cwa-chip" onClick={() => { if (!current.includes(o)) apply({ [key]: current.trim() ? `${current.trim()}, ${o}` : o }); }}>+ {o}</button>)}
          </div>
        )}
        {shot && q.shot !== undefined && (
          <>
            <p className="mt-4 text-sm font-semibold">How close are we?</p>
            <div className="mt-2 flex flex-wrap gap-2">{sizes.map((o) => <button key={o} type="button" className="cwa-chip" aria-pressed={shot.size === o} onClick={() => setShot(q.shot as number, { size: o })}>{o}</button>)}</div>
            <p className="mt-4 text-sm font-semibold">How does the camera move?</p>
            <div className="mt-2 flex flex-wrap gap-2">{moves.map((o) => <button key={o} type="button" className="cwa-chip" aria-pressed={shot.move === o} onClick={() => setShot(q.shot as number, { move: o })}>{o}</button>)}</div>
          </>
        )}
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <button type="button" className="cwa-btn" disabled={at === 0} onClick={() => setAt(at - 1)}>Back</button>
        <button type="button" className="underline text-sm" onClick={() => setAt(QUESTIONS.length)}>Review all</button>
        <button type="button" className="cwa-btn cwa-go" onClick={() => setAt(at + 1)}>{current ? "Next" : "Skip"}</button>
      </div>
    </div>
  );
}
