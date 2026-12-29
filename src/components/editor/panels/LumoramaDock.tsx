import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Sparkles } from "lucide-react";
import {
  chatDockGeometry,
  type DockPosition,
} from "@/lib/editor/chatDockGeometry";
import "./lumoramaDock.css";

function findWorkspace(
  sidebar: HTMLElement,
): HTMLElement | null {
  const parent = sidebar.parentElement;

  if (!parent) return null;

  const candidates = Array.from(parent.children)
    .filter((child): child is HTMLElement =>
      child instanceof HTMLElement &&
      child !== sidebar &&
      !child.contains(sidebar),
    )
    .map(element => ({
      element,
      rect: element.getBoundingClientRect(),
      hasCanvas: Boolean(
        element.matches("canvas") ||
        element.querySelector("canvas"),
      ),
    }))
    .filter(item =>
      item.rect.width >= 190 &&
      item.rect.height >= 100 &&
      !item.element.matches(
        'aside,nav,header,footer,[role="toolbar"]',
      ),
    );

  const canvasCandidates = candidates.filter(
    item => item.hasCanvas,
  );

  const possible = canvasCandidates.length
    ? canvasCandidates
    : candidates;

  possible.sort(
    (a, b) =>
      b.rect.width * b.rect.height -
      a.rect.width * a.rect.height,
  );

  if (!canvasCandidates.length && possible.length !== 1) {
    return null;
  }

  return possible[0]?.element ?? null;
}

export function LumoramaDock({
  children,
}: {
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);

  const [position, setPosition] =
    useState<DockPosition | null>(null);

  const [minimized, setMinimized] = useState(false);

  const [host] = useState(() => {
    if (typeof document === "undefined") return null;

    const element = document.createElement("div");

    element.className = "lmd-portal";

    return element;
  });

  useLayoutEffect(() => {
    if (!host) return;

    document.body.appendChild(host);

    return () => {
      host.remove();
    };
  }, [host]);

  useLayoutEffect(() => {
    if (!host) return;

    const sidebar = document.querySelector<HTMLElement>(
      "[data-lumorama-ai-sidebar]",
    );

    if (!sidebar || !sidebar.parentElement) return;

    const parent = sidebar.parentElement;

    let frame = 0;
    let observedWorkspace: HTMLElement | null = null;

    const resize = typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(() => schedule())
      : null;

    function measure() {
      frame = 0;

      if (!sidebar || !sidebar.isConnected) {
        setPosition(null);
        return;
      }

      const workspace = findWorkspace(sidebar);

      if (workspace !== observedWorkspace) {
        if (observedWorkspace) {
          resize?.unobserve(observedWorkspace);
        }

        observedWorkspace = workspace;

        if (workspace) resize?.observe(workspace);
      }

      if (!workspace) {
        setPosition(null);
        return;
      }

      const rect = workspace.getBoundingClientRect();
      const visual = window.visualViewport;

      const viewport = {
        left: visual?.offsetLeft ?? 0,
        top: visual?.offsetTop ?? 0,
        width: visual?.width ?? window.innerWidth,
        height: visual?.height ?? window.innerHeight,
      };

      const height = root.current?.getBoundingClientRect().height ?? 0;

      const next = chatDockGeometry(
        rect,
        viewport,
        height,
        minimized,
      );

      setPosition(previous => {
        if (
          previous?.left === next?.left &&
          previous?.top === next?.top &&
          previous?.width === next?.width &&
          previous?.compact === next?.compact
        ) {
          return previous;
        }

        return next;
      });
    }

    function schedule() {
      if (!frame) {
        frame = requestAnimationFrame(measure);
      }
    }

    resize?.observe(parent);
    resize?.observe(sidebar);

    if (root.current) {
      resize?.observe(root.current);
    }

    const changes = new MutationObserver(schedule);

    changes.observe(parent, {
      childList: true,
    });

    window.addEventListener("resize", schedule);
    window.addEventListener("orientationchange", schedule);
    window.addEventListener("scroll", schedule, true);

    window.visualViewport?.addEventListener("resize", schedule);
    window.visualViewport?.addEventListener("scroll", schedule);

    measure();

    return () => {
      cancelAnimationFrame(frame);
      resize?.disconnect();
      changes.disconnect();

      window.removeEventListener("resize", schedule);
      window.removeEventListener("orientationchange", schedule);
      window.removeEventListener("scroll", schedule, true);

      window.visualViewport?.removeEventListener("resize", schedule);
      window.visualViewport?.removeEventListener("scroll", schedule);
    };
  }, [host, minimized, Boolean(position)]);

  useEffect(() => {
    if (!position || minimized || !root.current) return;

    const textarea = root.current.querySelector("textarea");

    if (!textarea) return;

    const previous = textarea.getAttribute("placeholder");

    textarea.setAttribute(
      "placeholder",
      "Describe what you want to change…",
    );

    return () => {
      if (previous === null) {
        textarea.removeAttribute("placeholder");
      } else {
        textarea.setAttribute("placeholder", previous);
      }
    };
  }, [Boolean(position), minimized]);

  if (!host || !position) {
    return <>{children}</>;
  }

  return createPortal(
    <div
      ref={root}
      className={[
        "lmd-shell",
        "lma-chat",
        position.compact ? "lmd-compact" : "",
        minimized ? "lmd-minimized" : "",
      ].join(" ")}
      style={{
        position: "fixed",
        left: position.left,
        top: position.top,
        width: position.width,
      }}
      role="region"
      aria-label="Floating Lumorama AI chat"
      onPointerDown={event => event.stopPropagation()}
      onClick={event => event.stopPropagation()}
      onKeyDown={event => event.stopPropagation()}
    >
      {minimized ? (
        <button
          type="button"
          className="lmd-open"
          onClick={() => setMinimized(false)}
          aria-label="Expand Lumorama AI chat"
          aria-expanded="false"
        >
          <Sparkles size={17} aria-hidden="true" />
          <span>Ask Lumorama</span>
        </button>
      ) : (
        <>
          <div className="lmd-header">
            <div className="lmd-brand">
              <span className="lmd-icon">
                <Sparkles size={16} aria-hidden="true" />
              </span>
              <span>LUMORAMA AI</span>
            </div>

            <div className="lmd-tools">
              <span className="lmd-mode">
                <i aria-hidden="true" />
                LOCAL
              </span>

              <button
                type="button"
                className="lmd-minimize"
                aria-label="Minimize Lumorama AI chat"
                aria-expanded="true"
                title="Minimize"
                onClick={() => setMinimized(true)}
              >
                <ChevronDown size={19} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="lmd-body">
            {children}
          </div>
        </>
      )}
    </div>,
    host,
  );
}
