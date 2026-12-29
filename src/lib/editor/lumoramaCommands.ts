import type { Adjustments } from "./types";

export const fields = [
  "brightness", "contrast", "saturation", "vibrance",
  "highlights", "shadows", "warmth", "sharpness",
  "clarity", "grain", "vignette", "fade",
] as const;

export type Field = typeof fields[number];
type Recipe = Partial<Record<Field, number>>;

export const looks: Record<string, Recipe> = {
  "Neon city": {
    contrast: 24, vibrance: 29, saturation: 12,
    warmth: -12, clarity: 14, vignette: 20,
  },
  "Vintage 90s": {
    fade: 23, grain: 21, warmth: 14,
    saturation: -17, shadows: 12, contrast: 5,
  },
  "Midnight": {
    brightness: -14, contrast: 20, warmth: -22,
    shadows: -14, highlights: -8, vignette: 26,
  },
  "Summer glow": {
    warmth: 18, vibrance: 24, brightness: 8,
    highlights: -11, shadows: 9,
  },
  "Monochrome": {
    saturation: -100, contrast: 22, clarity: 12,
    sharpness: 9, grain: 7,
  },
  "Editorial": {
    contrast: 17, saturation: -14, clarity: 14,
    highlights: -15, sharpness: 12,
  },
  "Dream haze": {
    fade: 25, brightness: 10, shadows: 18,
    saturation: -10, warmth: 6, highlights: -8,
  },
  "Urban grit": {
    contrast: 28, saturation: -22, clarity: 24,
    grain: 15, vignette: 17, sharpness: 13,
  },
  "Ocean blue": {
    warmth: -24, vibrance: 20, contrast: 12,
    highlights: -14, clarity: 12,
  },
  "Autumn": {
    warmth: 23, saturation: 12, contrast: 13,
    shadows: 8, vignette: 11,
  },
  "Bright studio": {
    brightness: 16, shadows: 17, sharpness: 10,
    highlights: -12, clarity: 11,
  },
  "Matte black": {
    saturation: -100, fade: 16, grain: 11,
    shadows: 9, contrast: 18,
  },
  "Cinematic": {
    contrast: 20, saturation: -10, highlights: -18,
    shadows: -8, warmth: 6, vignette: 15, grain: 5,
  },
  "Golden hour": {
    warmth: 28, vibrance: 14, highlights: -12,
    shadows: 10, contrast: 8,
  },
  "Film look": {
    grain: 18, fade: 14, contrast: 9,
    saturation: -12, warmth: 8,
  },
  "Vivid colors": {
    vibrance: 25, saturation: 12,
    contrast: 12, clarity: 8,
  },
  "Soft portrait": {
    brightness: 6, shadows: 13, highlights: -10,
    warmth: 7, fade: 4,
  },
  "Moody": {
    brightness: -10, contrast: 24, shadows: -15,
    saturation: -18, warmth: -9, vignette: 20,
  },
  "Clean product": {
    brightness: 12, shadows: 15, clarity: 12,
    sharpness: 12, contrast: 8,
  },
  "Cool tones": {
    warmth: -23, contrast: 10, saturation: -6,
    highlights: -8,
  },
};

export const labels: Record<Field,string> = {
  brightness: "Brightness", contrast: "Contrast",
  saturation: "Saturation", vibrance: "Vibrance",
  highlights: "Highlights", shadows: "Shadows",
  warmth: "Warmth", sharpness: "Sharpness",
  clarity: "Clarity", grain: "Film grain",
  vignette: "Vignette", fade: "Fade",
};

const positive = new Set<Field>([
  "grain", "vignette", "fade", "sharpness",
]);

const aliases: Record<string,Recipe> = {
  "more dramatic": { contrast: 24, vignette: 18 },
  "less colorful": { saturation: -18 },
  "less saturated": { saturation: -20 },
  "more saturated": { saturation: 18 },
  "more detailed": { clarity: 16, sharpness: 12 },
  "enhance details": { clarity: 14, sharpness: 10 },
  "bring out details": { clarity: 16, shadows: 8 },
  "recover highlights": { highlights: -22 },
  "brighten shadows": { shadows: 20 },
  "lift shadows": { shadows: 18 },
  "reduce glare": { highlights: -20 },
  "more contrast": { contrast: 18 },
  "less contrast": { contrast: -18 },
  "soft colors": { saturation: -12, fade: 8 },
  "sunset lighting": { warmth: 24, highlights: -10, vibrance: 12 },
  "sunset": { warmth: 24, highlights: -10, vibrance: 12 },
  "cinematic sunset": {
    warmth: 22, contrast: 18, highlights: -15,
    shadows: -10, grain: 5, vignette: 12,
  },
  "film texture": { grain: 15, fade: 7 },
  "dramatic lighting": { contrast: 22, shadows: -18, vignette: 14 },
  "pop": { contrast: 15, vibrance: 22, clarity: 9 },
  "warmer": { warmth: 18 },
  "warm": { warmth: 18 },
  "warm the colors": { warmth: 18 },
  "cooler": { warmth: -18 },
  "cool": { warmth: -18 },
  "brighter": { brightness: 15 },
  "brighten": { brightness: 15 },
  "darker": { brightness: -15 },
  "darken": { brightness: -15 },
  "sharper": { sharpness: 15 },
  "sharpen": { sharpness: 15 },
  "more colorful": { vibrance: 18 },
  "more vibrant": { vibrance: 18 },
  "deepen the shadows": { shadows: -15 },
  "lift the shadows": { shadows: 15 },
  "soften highlights": { highlights: -15 },
  "film grain": { grain: 12 },
  "subtle film grain": { grain: 6 },
  "subtle grain": { grain: 6 },
  "subtle vignette": { vignette: 10 },
  "high contrast": { contrast: 22 },
};

export type Operation = {
  key: Field;
  before: number;
  after: number;
};

export function planEdit(input: string, base: Adjustments) {
  const text = input.toLowerCase().trim()
    .replace(/[.!?]+$/g, "")
    .replace(/\s+/g, " ");

  const pieces = text.split(/\s*(?:,|;|\band\b|\bthen\b)\s*/)
    .filter(Boolean);

  const next = { ...base };
  const errors: string[] = [];

  if (!pieces.length || input.length > 350 || pieces.length > 12) {
    return {
      next, operations: [] as Operation[],
      errors: ["Enter between 1 and 12 short editing instructions."],
    };
  }

  const set = (key: Field, value: number) => {
    if (!Number.isFinite(value)) return;
    const min = positive.has(key) ? 0 : -100;
    next[key] = Math.max(min, Math.min(100, Math.round(value)));
  };

  const add = (recipe: Recipe) => {
    for (const key of fields) {
      const value = recipe[key];
      if (value !== undefined) set(key, next[key] + value);
    }
  };

  for (const raw of pieces) {
    const part = raw
      .replace(/^please /, "")
      .replace(/^make (?:this photo|this image|the photo|the image|it) /, "")
      .replace(/^(?:apply|give it) /, "")
      .replace(/^(?:a|an) /, "")
      .replace(/ (?:look|style|effect)$/, "")
      .trim();

    const preset = Object.keys(looks).find(
      key => key.toLowerCase() === part ||
        key.toLowerCase() === part + " look"
    );

    if (preset) {
      add(looks[preset]!);
      continue;
    }

    const alias = part.replace(/^add /, "");

    if (Object.prototype.hasOwnProperty.call(aliases, alias)) {
      add(aliases[alias]!);
      continue;
    }

    const command = part.match(
      /^(increase|decrease|reduce|lower|raise|add|more|less|set) (?:the )?(brightness|contrast|saturation|vibrance|highlights|shadows|warmth|sharpness|clarity|grain|vignette|fade)(?: (?:by |to )?(-?\d{1,3})%?)?$/
    );

    if (command) {
      const action = command[1]!;
      const key = command[2] as Field;
      const amount = command[3] === undefined ? 15 : Number(command[3]);

      if (Math.abs(amount) > 100 ||
          (action !== "set" && amount < 0) ||
          (action === "set" && command[3] === undefined) ||
          (action === "set" && positive.has(key) && amount < 0)) {
        errors.push(raw);
        continue;
      }

      const down = ["decrease","reduce","lower","less"].includes(action);
      set(key, action === "set"
        ? amount : next[key] + (down ? -amount : amount));
      continue;
    }

    errors.push(raw);
  }

  const operations = fields
    .filter(key => next[key] !== base[key])
    .map(key => ({ key, before: base[key], after: next[key] }));

  if (errors.length) {
    return {
      next: { ...base },
      operations: [] as Operation[],
      errors,
    };
  }

  return { next, operations, errors };
}


export function scaleEdit(
  base: Adjustments,
  plan: ReturnType<typeof planEdit>,
  strength: number,
) {
  const amount = Number.isFinite(strength)
    ? Math.max(0, Math.min(100, strength)) / 100
    : 0;

  const next = { ...base };

  if (plan.errors.length) {
    return {
      next,
      operations: [] as Operation[],
      errors: plan.errors,
    };
  }

  const operations: Operation[] = [];

  for (const operation of plan.operations) {
    const before = base[operation.key];
    const after = Math.round(
      before + (operation.after - before) * amount
    );

    if (after !== before) {
      next[operation.key] = after;
      operations.push({
        key: operation.key,
        before,
        after,
      });
    }
  }

  return { next, operations, errors: [] as string[] };
}
