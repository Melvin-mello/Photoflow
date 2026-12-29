export interface DockRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface DockPosition {
  left: number;
  top: number;
  width: number;
  compact: boolean;
}

export function chatDockGeometry(
  workspace: DockRect,
  viewport: DockRect,
  measuredHeight: number,
  minimized: boolean,
): DockPosition | null {
  const values = [
    workspace.left,
    workspace.top,
    workspace.width,
    workspace.height,
    viewport.left,
    viewport.top,
    viewport.width,
    viewport.height,
    measuredHeight,
  ];

  if (!values.every(Number.isFinite)) return null;

  const left = Math.max(workspace.left, viewport.left);
  const top = Math.max(workspace.top, viewport.top);

  const right = Math.min(
    workspace.left + workspace.width,
    viewport.left + viewport.width,
  );

  const bottom = Math.min(
    workspace.top + workspace.height,
    viewport.top + viewport.height,
  );

  const availableWidth = right - left;
  const availableHeight = bottom - top;

  if (availableWidth < 190 || availableHeight < 100) {
    return null;
  }

  const compact =
    availableWidth < 370 || availableHeight < 390;

  const horizontalPadding = compact ? 10 : 18;

  const width = minimized
    ? Math.min(190, availableWidth - horizontalPadding * 2)
    : Math.min(
        580,
        availableWidth - horizontalPadding * 2,
        Math.max(290, availableWidth * 0.81),
      );

  const height = Math.max(
    1,
    measuredHeight || (minimized ? 48 : compact ? 120 : 142),
  );

  if (height + 20 > availableHeight) return null;

  const lowerGap = minimized
    ? Math.min(45, availableHeight * 0.06)
    : Math.min(
        180,
        Math.max(
          compact ? 14 : 35,
          availableHeight * 0.115,
        ),
      );

  const y = Math.max(
    top + 10,
    Math.min(
      bottom - height - 10,
      bottom - height - lowerGap,
    ),
  );

  return {
    left: Math.round(left + (availableWidth - width) / 2),
    top: Math.round(y),
    width: Math.floor(width),
    compact,
  };
}
