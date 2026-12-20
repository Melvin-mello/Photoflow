/*
 * Lumora environmental typography.
 *
 * The cinematic renderer is the only source of projection.
 * The presented video frame is the only animation timebase.
 * No independent playback loop or React frame updates.
 */

import {
  environmentCues,
  environmentSettings as settings,
} from "./environmentalCues";
import type {
  EnvironmentCue,
  EnvironmentPoint,
} from "./environmentalCues";

type Project = (
  x: number,
  y: number,
) => { x: number; y: number } | null;

export interface EnvironmentalTypography {
  present: (frame: number, project: Project) => void;
  refresh: () => void;
  destroy: () => void;
}

interface Bounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const protectedSelector = [
  "header",
  "footer",
  "nav",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "p",
  "li",
  "blockquote",
  "figure",
  "img",
  "picture",
  "svg",
  "video",
  "canvas",
  "form",
  "label",
  "input",
  "textarea",
  "select",
  "button",
  "a",
  "summary",
  "details",
  "table",
  "iframe",
  "[role=button]",
  "[role=slider]",
  "[role=dialog]",
  "[role=status]",
  "[role=alert]",
  "[role=menu]",
  "[contenteditable=true]",
  ".ui-hero-copy",
  ".ui-cta-surface",
  ".lc-glass-feature",
  ".lc-glass-quote",
  ".lc-glass-price",
  ".sticky",
  ".fixed",
].join(",");

function smooth(value: number): number {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

function interpolate(
  a: EnvironmentPoint,
  b: EnvironmentPoint,
  t: number,
): EnvironmentPoint {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
  ];
}

function cueOpacity(
  cue: EnvironmentCue,
  frame: number,
): number {
  const incoming = smooth(
    (frame - cue.start) / cue.fade,
  );
  const outgoing = smooth(
    (cue.end - frame) / cue.fade,
  );
  return Math.min(
    settings.maximumOpacity,
    cue.strength,
  ) * Math.min(incoming, outgoing);
}

function intersects(
  a: Bounds,
  b: Bounds,
  clearance: number,
): boolean {
  return (
    a.left < b.right + clearance &&
    a.right > b.left - clearance &&
    a.top < b.bottom + clearance &&
    a.bottom > b.top - clearance
  );
}

export function createEnvironmentalTypography(
  world: HTMLDivElement,
  root: HTMLElement,
): EnvironmentalTypography {
  const layer = document.createElement("div");
  layer.className = "lc-environment";
  layer.setAttribute("aria-hidden", "true");

  const labels = environmentCues.map((cue) => {
    const label = document.createElement("span");
    label.className = "lc-environment-label";
    label.textContent = cue.text;
    label.dataset.tone = cue.tone;
    layer.appendChild(label);
    return label;
  });

  world.appendChild(layer);

  const preferences = [
    window.matchMedia("(prefers-reduced-motion: reduce)"),
    window.matchMedia("(prefers-reduced-transparency: reduce)"),
    window.matchMedia("(prefers-contrast: more)"),
    window.matchMedia("(forced-colors: active)"),
    window.matchMedia("(pointer: coarse)"),
  ];

  let destroyed = false;
  let frame = -1;
  let projection: Project | null = null;
  let active = -1;
  let scheduled = 0;
  let dirty = true;
  let candidates: Element[] = [];
  let previousTransform = "";
  let previousOpacity = "";

  function hide(): void {
    if (active >= 0) {
      labels[active].style.visibility = "hidden";
      labels[active].style.opacity = "0";
      active = -1;
    }
    previousTransform = "";
    previousOpacity = "";
  }

  function allowed(): boolean {
    return (
      !destroyed &&
      !document.hidden &&
      world.isConnected &&
      root.isConnected &&
      !root.hasAttribute("data-lc-solid") &&
      !document.documentElement.classList.contains("contrast") &&
      window.innerWidth >= settings.minWidth &&
      window.innerHeight >= settings.minHeight &&
      !preferences.some((query) => query.matches)
    );
  }

  function collect(): void {
    const found = new Set<Element>();

    for (const element of document.querySelectorAll(
      protectedSelector,
    )) {
      if (
        world.contains(element) ||
        element.contains(world) ||
        element.closest(
          "script,style,template,noscript,[hidden]",
        )
      ) continue;

      found.add(element);
    }

    /*
     * Protect ordinary text not wrapped in a semantic
     * heading, link, paragraph or known component.
     */
    const walker = document.createTreeWalker(
      root,
      NodeFilter.SHOW_TEXT,
    );

    let node: Node | null;

    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (
        !parent ||
        !node.textContent?.trim() ||
        world.contains(parent) ||
        parent.contains(world) ||
        parent.closest(
          "script,style,template,noscript,[hidden]",
        )
      ) continue;

      if (!parent.closest(protectedSelector)) {
        found.add(parent);
      }
    }

    /*
     * A protected parent already covers its descendants.
     * Avoid measuring every icon and word within a card.
     */
    candidates = Array.from(found).filter((element) => {
      let parent = element.parentElement;

      while (parent && parent !== document.body) {
        if (found.has(parent)) return false;
        parent = parent.parentElement;
      }

      return true;
    });

    dirty = false;
  }

  function occupied(
    width: number,
    height: number,
  ): Bounds[] {
    if (dirty) collect();

    const result: Bounds[] = [];
    const gap = settings.clearance;

    for (const element of candidates) {
      if (!element.isConnected) {
        dirty = true;
        continue;
      }

      const rect = element.getBoundingClientRect();

      if (
        rect.width < 1 ||
        rect.height < 1 ||
        rect.bottom < -gap ||
        rect.top > height + gap ||
        rect.right < -gap ||
        rect.left > width + gap
      ) continue;

      result.push(rect);
    }

    return result;
  }

  function draw(): void {
    if (!allowed() || !projection || frame < 0) {
      hide();
      return;
    }

    const index = environmentCues.findIndex(
      (cue) => frame > cue.start && frame < cue.end,
    );

    if (index < 0) {
      hide();
      return;
    }

    const cue = environmentCues[index];
    const opacity = cueOpacity(cue, frame);

    if (opacity < .015) {
      hide();
      return;
    }

    const label = labels[index];

    /*
     * Read geometry in one batch before writing transforms.
     * Hidden labels retain measurable layout.
     */
    const scene = world.getBoundingClientRect();
    const width = scene.width;
    const height = scene.height;
    const labelWidth = label.offsetWidth;
    const labelHeight = label.offsetHeight;

    if (
      width < settings.minWidth ||
      height < settings.minHeight ||
      !labelWidth ||
      !labelHeight
    ) {
      hide();
      return;
    }

    const obstacles = occupied(width, height);

    const t = smooth(
      (frame - cue.start) / (cue.end - cue.start),
    );

    const anchors: EnvironmentPoint[] = [
      interpolate(cue.from, cue.to, t),
      ...cue.alternatives,
    ];

    let best: {
      x: number;
      y: number;
      strength: number;
    } | null = null;

    for (const point of anchors) {
      const position = projection(point[0], point[1]);

      if (
        !position ||
        !Number.isFinite(position.x) ||
        !Number.isFinite(position.y)
      ) continue;

      const x = position.x - labelWidth / 2;
      const y = position.y - labelHeight / 2;

      if (
        x < settings.safeEdge ||
        x + labelWidth > width - settings.safeEdge ||
        y < settings.topClearance ||
        y + labelHeight > height - settings.bottomClearance
      ) continue;

      const bounds: Bounds = {
        left: scene.left + x,
        top: scene.top + y,
        right: scene.left + x + labelWidth,
        bottom: scene.top + y + labelHeight,
      };

      let blocked = false;
      let distance = Number.POSITIVE_INFINITY;

      for (const area of obstacles) {
        if (intersects(
          bounds,
          area,
          settings.clearance,
        )) {
          blocked = true;
          break;
        }

        const separation = Math.max(
          area.left - bounds.right,
          bounds.left - area.right,
          area.top - bounds.bottom,
          bounds.top - area.bottom,
        );

        distance = Math.min(distance, separation);
      }

      if (blocked) continue;

      const strength = smooth(
        (distance - settings.clearance) / 36,
      );

      if (strength < .05) continue;

      best = { x, y, strength };
      break;
    }

    if (!best) {
      hide();
      return;
    }

    if (active !== index) {
      hide();
      active = index;
      label.style.visibility = "visible";
    }

    const transform =
      `translate3d(${best.x.toFixed(2)}px,` +
      `${best.y.toFixed(2)}px,0)`;

    const alpha = (
      opacity * best.strength
    ).toFixed(3);

    if (transform !== previousTransform) {
      label.style.transform = transform;
      previousTransform = transform;
    }

    if (alpha !== previousOpacity) {
      label.style.opacity = alpha;
      previousOpacity = alpha;
    }
  }

  function safeDraw(): void {
    if (destroyed) return;

    try {
      draw();
    } catch {
      /*
       * Decorative typography must never interrupt
       * video presentation or the existing website.
       */
      hide();
    }
  }

  function refresh(): void {
    if (destroyed || scheduled || frame < 0) return;

    scheduled = window.requestAnimationFrame(() => {
      scheduled = 0;
      safeDraw();
    });
  }

  function invalidate(): void {
    dirty = true;
    refresh();
  }

  function present(
    nextFrame: number,
    project: Project,
  ): void {
    if (destroyed) return;

    frame = nextFrame;
    projection = project;

    if (!allowed()) {
      hide();
      return;
    }

    if (!environmentCues.some(
      (cue) => frame > cue.start && frame < cue.end,
    )) {
      hide();
      return;
    }

    refresh();
  }

  const mutation = new MutationObserver((records) => {
    if (records.some(
      (record) => !world.contains(record.target),
    )) invalidate();
  });

  mutation.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: [
      "class",
      "hidden",
      "open",
      "aria-expanded",
      "aria-hidden",
    ],
  });

  const resizeObserver =
    typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(invalidate)
      : null;

  resizeObserver?.observe(root);

  for (const query of preferences) {
    query.addEventListener("change", invalidate);
  }

  window.addEventListener("scroll", refresh, {
    passive: true,
    capture: true,
  });

  window.addEventListener("resize", invalidate, {
    passive: true,
  });

  window.addEventListener("pageshow", invalidate);

  document.addEventListener(
    "visibilitychange",
    invalidate,
  );

  document.addEventListener(
    "transitionend",
    invalidate,
    true,
  );

  document.addEventListener(
    "animationend",
    invalidate,
    true,
  );

  document.addEventListener(
    "load",
    invalidate,
    true,
  );

  document.fonts?.addEventListener(
    "loadingdone",
    invalidate,
  );

  window.visualViewport?.addEventListener(
    "resize",
    invalidate,
  );

  function destroy(): void {
    if (destroyed) return;

    destroyed = true;

    if (scheduled) {
      window.cancelAnimationFrame(scheduled);
      scheduled = 0;
    }

    mutation.disconnect();
    resizeObserver?.disconnect();

    for (const query of preferences) {
      query.removeEventListener("change", invalidate);
    }

    window.removeEventListener(
      "scroll",
      refresh,
      true,
    );

    window.removeEventListener(
      "resize",
      invalidate,
    );

    window.removeEventListener(
      "pageshow",
      invalidate,
    );

    document.removeEventListener(
      "visibilitychange",
      invalidate,
    );

    document.removeEventListener(
      "transitionend",
      invalidate,
      true,
    );

    document.removeEventListener(
      "animationend",
      invalidate,
      true,
    );

    document.removeEventListener(
      "load",
      invalidate,
      true,
    );

    document.fonts?.removeEventListener(
      "loadingdone",
      invalidate,
    );

    window.visualViewport?.removeEventListener(
      "resize",
      invalidate,
    );

    candidates = [];
    projection = null;
    layer.remove();
  }

  return { present, refresh, destroy };
}
