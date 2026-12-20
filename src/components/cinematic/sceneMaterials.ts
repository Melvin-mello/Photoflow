import { clamp01 } from "./cinematicConfig";

interface ScenePoint {
  at: number;
  rgb: readonly [number, number, number];
  protection: number;
  reflection: number;
}

const scenePoints: readonly ScenePoint[] = [
  { at: 0, rgb: [28,88,96], protection: .19, reflection: .12 },
  { at: .05, rgb: [47,116,120], protection: .22, reflection: .14 },
  { at: .10, rgb: [147,77,66], protection: .23, reflection: .13 },
  { at: .15, rgb: [193,109,48], protection: .23, reflection: .15 },
  { at: .20, rgb: [139,113,83], protection: .24, reflection: .12 },
  { at: .25, rgb: [34,73,84], protection: .18, reflection: .11 },
  { at: .29, rgb: [54,102,147], protection: .22, reflection: .14 },
  { at: .32, rgb: [64,129,125], protection: .23, reflection: .12 },
  { at: .35, rgb: [118,123,145], protection: .29, reflection: .11 },
  { at: .40, rgb: [170,56,118], protection: .28, reflection: .13 },
  { at: .45, rgb: [66,103,139], protection: .29, reflection: .12 },
  { at: .50, rgb: [40,79,130], protection: .24, reflection: .12 },
  { at: .55, rgb: [90,73,110], protection: .23, reflection: .11 },
  { at: .60, rgb: [62,53,65], protection: .16, reflection: .10 },
  { at: .70, rgb: [64,56,68], protection: .16, reflection: .11 },
  { at: .80, rgb: [75,61,65], protection: .16, reflection: .12 },
  { at: .90, rgb: [81,65,62], protection: .17, reflection: .13 },
  { at: 1, rgb: [84,66,60], protection: .17, reflection: .12 },
];

function mix(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export function applySceneMaterials(
  root: HTMLElement,
  progress: number,
) {
  const p = clamp01(progress);

  let index = 1;

  while (
    index < scenePoints.length - 1 &&
    p > scenePoints[index].at
  ) {
    index++;
  }

  const a = scenePoints[index - 1];
  const b = scenePoints[index];

  const phase = clamp01(
    (p - a.at) / Math.max(.0001, b.at - a.at)
  );

  const t = phase * phase * (3 - 2 * phase);

  const rgb = a.rgb.map((value, i) =>
    Math.round(mix(value, b.rgb[i], t))
  );

  root.style.setProperty(
    "--lc-scene-rgb",
    rgb.join(" ")
  );

  root.style.setProperty(
    "--lc-protection",
    mix(a.protection, b.protection, t).toFixed(3)
  );

  root.style.setProperty(
    "--lc-reflection",
    mix(a.reflection, b.reflection, t).toFixed(3)
  );
}

export function clearSceneMaterials(root: HTMLElement) {
  for (const property of [
    "--lc-scene-rgb",
    "--lc-protection",
    "--lc-reflection",
  ]) {
    root.style.removeProperty(property);
  }
}
