import { useEffect, useState } from "react";

type Group = [label: string, options: string[]];
const KEEP: Group = ["Keep unchanged", ["faces and identity", "body shape", "clothing", "colours", "background", "framing", "text and logos"]];
const STRENGTH: Group = ["Edit strength", ["very subtle", "natural", "bold"]];
const WHERE: Group = ["Where is it?", ["left side", "centre", "right side", "in the foreground", "in the background", "top", "bottom"]];
const LIGHT: Group = ["Match the light", ["same as the original", "soft daylight", "golden hour", "studio light", "night"]];

const GROUPS: Record<string, Group[]> = {
  "remove-bg": [["Edges", ["crisp", "soft and natural", "preserve every hair strand"]], ["New backdrop", ["transparent", "pure white", "pure black"]]],
  erase: [WHERE, ["Fill the space with", ["the matching background", "plain wall", "sky", "grass", "floor"]]],
  "edit-area": [WHERE, ["Finish", ["realistic fabric", "glossy", "matte", "metallic"]], LIGHT],
  enhance: [["Improve", ["sharpness", "noise", "exposure", "colour", "shadow detail", "low resolution"]], ["Look", ["true to life", "crisp commercial", "warm", "cool"]]],
  "new-bg": [["Depth", ["blurred background", "everything sharp"]], ["Time", ["sunrise", "midday", "sunset", "night"]], LIGHT],
  restore: [["Repair", ["scratches", "tears", "stains", "fading", "blur", "missing corners"]], ["Colour", ["keep original tones", "neutral black and white", "gently colourise"]]],
  colorize: [["Palette", ["true to life", "warm vintage", "vivid", "muted"]]],
  retouch: [["Retouch", ["even skin", "remove blemishes", "brighten eyes", "whiten teeth slightly", "tidy stray hair", "reduce shine"]]],
  relight: [["Direction", ["from the front", "from the left", "from the right", "from behind", "from above"]], ["Shadows", ["soft", "defined", "dramatic"]]],
  expand: [["Extend", ["all sides", "left and right", "top", "bottom"]], ["Final shape", ["square 1:1", "portrait 4:5", "story 9:16", "landscape 16:9"]]],
  art: [["Brushwork", ["fine detail", "loose strokes", "flat shapes"]], ["Palette", ["original colours", "pastel", "vivid", "monochrome"]]],
};
const MULTI = new Set(["Keep unchanged", "Improve", "Repair", "Retouch"]);

export function PromptMaster({ toolId, base, onChange }: { toolId: string; base: string; onChange: (v: string) => void }) {
  const [picks, setPicks] = useState<Record<string, string[]>>({});
  const [more, setMore] = useState("");
  const [custom, setCustom] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const groups = [...(GROUPS[toolId] ?? []), ...(toolId === "remove-bg" ? [] : [KEEP, STRENGTH])];

  const lines = [base];
  for (const [label] of groups) if (picks[label]?.length) lines.push(`${label}: ${picks[label].join(", ")}.`);
  if (more.trim()) lines.push(`Also important: ${more.trim()}`);
  lines.push("Change only what is described. Return only the edited image, at the highest resolution you can.");
  const out = base ? custom ?? lines.join("\n") : "";

  useEffect(() => onChange(out), [out, onChange]);

  const toggle = (label: string, o: string) => {
    setCustom(null);
    setPicks((p) => {
      const cur = p[label] ?? [];
      const next = cur.includes(o) ? cur.filter((x) => x !== o) : MULTI.has(label) ? [...cur, o] : [o];
      return { ...p, [label]: next };
    });
  };
  const count = groups.filter(([l]) => picks[l]?.length).length + (more.trim() ? 1 : 0);

  return (
    <div onKeyDown={(e) => e.stopPropagation()}>
      <p><b>Master prompt builder</b> · {count} of {groups.length + 1} details added</p>
      <progress className="w-full" max={groups.length + 1} value={count} aria-label="Prompt detail" />
      {groups.map(([label, options]) => (
        <fieldset key={label} className="mt-3">
          <legend className="text-sm font-bold">{label}</legend>
          <div className="lai-chips">
            {options.map((o) => <button type="button" key={o} aria-pressed={!!picks[label]?.includes(o)} onClick={() => toggle(label, o)}>{o}</button>)}
          </div>
        </fieldset>
      ))}
      <label>
        Anything else that must be exactly right?
        <textarea rows={2} maxLength={400} value={more} onChange={(e) => { setMore(e.target.value); setCustom(null); }} />
      </label>
      {base ? (
        <>
          <label>
            Your final prompt (you can edit it)
            <textarea rows={7} maxLength={2500} value={out} onChange={(e) => setCustom(e.target.value)} />
          </label>
          <button type="button" className="lai-btn" onClick={() => void navigator.clipboard?.writeText(out).then(() => setNote("Copied."), () => setNote("Select the text and copy it."))}>Copy prompt</button>
          {note && <p role="status">{note}</p>}
        </>
      ) : <p>Describe the change above to build your prompt.</p>}
    </div>
  );
}
