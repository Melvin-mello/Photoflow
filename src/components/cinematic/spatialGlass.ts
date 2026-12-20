/*
 * Lumora spatial glass interaction.
 *
 * Event-driven pointer response for selected homepage cards.
 * No continuous animation loop, global pointer tracking,
 * scroll interception, React frame state or video changes.
 */

import { cinematicConfig } from "./cinematicConfig";

const cardSelector = [
  ".lc-glass-feature",
  ".lc-glass-quote",
  ".lc-glass-price",
].join(",");

const settings = {
  maxTilt: cinematicConfig.effects.cardTilt,
  pointerDepth: cinematicConfig.effects.pointerDepth,
  minWidth: cinematicConfig.mobileBreakpoint,
  reflection: .17,
  quoteReflection: .105,
  priceReflection: .125,
  featuredReflection: .15,
} as const;

const properties = [
  "--lc-pointer-x",
  "--lc-pointer-y",
  "--lc-tilt-x",
  "--lc-tilt-y",
  "--lc-card-depth",
  "--lc-light-strength",
] as const;

function clamp(value: number): number {
  return Math.max(-1, Math.min(1, value));
}

export function createSpatialGlass(
  root: HTMLElement,
): () => void {
  const capable = window.matchMedia(
    "(hover: hover) and (pointer: fine)",
  );

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  );

  const reducedTransparency = window.matchMedia(
    "(prefers-reduced-transparency: reduce)",
  );

  const contrast = window.matchMedia(
    "(prefers-contrast: more)",
  );

  const forced = window.matchMedia(
    "(forced-colors: active)",
  );

  const queries = [
    capable,
    reducedMotion,
    reducedTransparency,
    contrast,
    forced,
  ];

  let destroyed = false;
  let enabled = false;
  let scheduled = 0;
  let active: HTMLElement | null = null;
  let target: HTMLElement | null = null;
  let clientX = 0;
  let clientY = 0;

  function permitted(): boolean {
    return (
      !destroyed &&
      !document.hidden &&
      root.isConnected &&
      root.hasAttribute("data-lumora-film") &&
      !root.hasAttribute("data-lc-solid") &&
      !document.documentElement.classList.contains(
        "contrast",
      ) &&
      window.innerWidth >= settings.minWidth &&
      capable.matches &&
      !reducedMotion.matches &&
      !reducedTransparency.matches &&
      !contrast.matches &&
      !forced.matches
    );
  }

  function clearCard(card: HTMLElement): void {
    card.removeAttribute("data-lc-pointer");

    for (const key of properties) {
      card.style.removeProperty(key);
    }
  }

  function reset(): void {
    if (scheduled) {
      window.cancelAnimationFrame(scheduled);
      scheduled = 0;
    }

    if (active) clearCard(active);

    active = null;
    target = null;
  }

  function resolveCard(
    node: EventTarget | null,
  ): HTMLElement | null {
    if (!(node instanceof Element)) return null;

    const card = node.closest<HTMLElement>(
      cardSelector,
    );

    if (
      !card ||
      !root.contains(card) ||
      card.closest("[hidden], [inert]") ||
      card.closest('[aria-hidden="true"]')
    ) return null;

    return card;
  }

  function update(): void {
    scheduled = 0;

    if (
      !enabled ||
      !permitted() ||
      !target ||
      !target.isConnected
    ) {
      reset();
      return;
    }

    const card = target;

    /*
     * Feature cards already have a stable link wrapper.
     * Read the wrapper instead of the tilted surface to
     * prevent transform feedback and edge oscillation.
     */

    const feature = card.classList.contains(
      "lc-glass-feature",
    );

    const reference = feature
      ? card.closest("a") || card
      : card;

    const rect = reference.getBoundingClientRect();

    if (
      rect.width < 2 ||
      rect.height < 2 ||
      clientX < rect.left ||
      clientX > rect.right ||
      clientY < rect.top ||
      clientY > rect.bottom
    ) {
      reset();
      return;
    }

    const nx = clamp(
      ((clientX - rect.left) / rect.width) * 2 - 1,
    );

    const ny = clamp(
      ((clientY - rect.top) / rect.height) * 2 - 1,
    );

    const x = (nx + 1) * 50;
    const y = (ny + 1) * 50;

    const tiltX = feature
      ? -ny * settings.maxTilt
      : 0;

    const tiltY = feature
      ? nx * settings.maxTilt
      : 0;

    const depth = feature
      ? Math.min(
          4,
          Math.min(rect.width, rect.height) *
            settings.pointerDepth,
        )
      : 0;

    const strength = card.classList.contains(
      "lc-glass-featured",
    )
      ? settings.featuredReflection
      : card.classList.contains("lc-glass-price")
        ? settings.priceReflection
        : card.classList.contains("lc-glass-quote")
          ? settings.quoteReflection
          : settings.reflection;

    if (active && active !== card) {
      clearCard(active);
    }

    active = card;

    card.style.setProperty(
      "--lc-pointer-x",
      `${x.toFixed(1)}%`,
    );

    card.style.setProperty(
      "--lc-pointer-y",
      `${y.toFixed(1)}%`,
    );

    card.style.setProperty(
      "--lc-tilt-x",
      `${tiltX.toFixed(2)}deg`,
    );

    card.style.setProperty(
      "--lc-tilt-y",
      `${tiltY.toFixed(2)}deg`,
    );

    card.style.setProperty(
      "--lc-card-depth",
      `${depth.toFixed(2)}px`,
    );

    card.style.setProperty(
      "--lc-light-strength",
      strength.toString(),
    );

    if (!card.hasAttribute("data-lc-pointer")) {
      card.setAttribute("data-lc-pointer", "");
    }
  }

  function queue(event: PointerEvent): void {
    if (
      !enabled ||
      event.pointerType === "touch" ||
      event.buttons !== 0
    ) {
      reset();
      return;
    }

    const card = resolveCard(event.target);

    if (!card) {
      if (active || target) reset();
      return;
    }

    target = card;
    clientX = event.clientX;
    clientY = event.clientY;

    if (!scheduled) {
      scheduled = window.requestAnimationFrame(update);
    }
  }

  function leave(event: PointerEvent): void {
    const next = resolveCard(event.relatedTarget);

    if (next && (next === active || next === target)) {
      return;
    }

    reset();
  }

  function keyboard(event: KeyboardEvent): void {
    if (
      event.key === "Tab" ||
      event.key === "Escape"
    ) reset();
  }

  function attach(): void {
    if (enabled || destroyed) return;

    enabled = true;

    root.addEventListener("pointermove", queue, {
      passive: true,
    });

    root.addEventListener("pointerover", queue, {
      passive: true,
    });

    root.addEventListener("pointerout", leave, {
      passive: true,
    });

    root.addEventListener("pointerleave", reset, {
      passive: true,
    });

    root.addEventListener("pointercancel", reset, {
      passive: true,
    });

    root.addEventListener("pointerdown", reset, {
      passive: true,
    });

    window.addEventListener("scroll", reset, {
      passive: true,
      capture: true,
    });

    window.addEventListener("blur", reset);

    document.addEventListener("keydown", keyboard);
  }

  function detach(): void {
    reset();

    if (!enabled) return;

    enabled = false;

    root.removeEventListener("pointermove", queue);
    root.removeEventListener("pointerover", queue);
    root.removeEventListener("pointerout", leave);
    root.removeEventListener("pointerleave", reset);
    root.removeEventListener("pointercancel", reset);
    root.removeEventListener("pointerdown", reset);

    window.removeEventListener("scroll", reset, true);
    window.removeEventListener("blur", reset);

    document.removeEventListener("keydown", keyboard);
  }

  function configure(): void {
    if (permitted()) {
      attach();
    } else {
      detach();
    }
  }

  function resize(): void {
    reset();
    configure();
  }

  const observer = new MutationObserver(configure);

  observer.observe(root, {
    attributes: true,
    attributeFilter: [
      "data-lumora-film",
      "data-lc-solid",
    ],
  });

  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });

  for (const query of queries) {
    query.addEventListener("change", configure);
  }

  window.addEventListener("resize", resize, {
    passive: true,
  });

  document.addEventListener(
    "visibilitychange",
    configure,
  );

  configure();

  return () => {
    if (destroyed) return;

    destroyed = true;

    detach();
    observer.disconnect();

    for (const query of queries) {
      query.removeEventListener("change", configure);
    }

    window.removeEventListener("resize", resize);

    document.removeEventListener(
      "visibilitychange",
      configure,
    );
  };
}
