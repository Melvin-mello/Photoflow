/*
 * Environmental typography for the approved source footage.
 *
 * Frame coordinates reference the original 60 fps, 1123-frame
 * source, not document sections or a second timebase.
 *
 * Positions are normalized against the complete source image.
 * Anchors are manually authored composition points, not automatic
 * object tracking.
 */

export type EnvironmentPoint =
  readonly [number, number];

export interface EnvironmentCue {
  readonly text: string;
  readonly start: number;
  readonly end: number;
  readonly fade: number;
  readonly from: EnvironmentPoint;
  readonly to: EnvironmentPoint;
  readonly alternatives: readonly EnvironmentPoint[];
  readonly tone: "light" | "dark";
  readonly strength: number;
}

export const environmentSettings = {
  minWidth: 1024,
  minHeight: 600,
  safeEdge: 32,
  clearance: 22,
  topClearance: 84,
  bottomClearance: 54,
  maximumOpacity: .70,
} as const;

export const environmentCues: readonly EnvironmentCue[] = [
  {
    text: "LIGHT THROUGH LEAVES",
    start: 36,
    end: 132,
    fade: 22,
    from: [.73, .465],
    to: [.69, .458],
    alternatives: [
      [.26, .445],
      [.72, .545],
      [.27, .555],
    ],
    tone: "light",
    strength: .65,
  },
  {
    text: "ROOFLINES",
    start: 140,
    end: 211,
    fade: 17,
    from: [.24, .485],
    to: [.29, .472],
    alternatives: [
      [.76, .455],
      [.25, .55],
      [.74, .54],
    ],
    tone: "light",
    strength: .63,
  },
  {
    text: "REFLECTED LIGHT",
    start: 226,
    end: 274,
    fade: 13,
    from: [.70, .53],
    to: [.65, .545],
    alternatives: [
      [.25, .48],
      [.76, .46],
      [.28, .55],
    ],
    tone: "light",
    strength: .59,
  },
  /*
   * Deliberately quiet during the embedded transition,
   * portrait treatments and existing source captions.
   */
  {
    text: "STABILIZED MOTION",
    start: 678,
    end: 830,
    fade: 30,
    from: [.23, .415],
    to: [.27, .43],
    alternatives: [
      [.77, .42],
      [.24, .51],
      [.76, .51],
    ],
    tone: "light",
    strength: .56,
  },
  {
    text: "LENS AXIS",
    start: 865,
    end: 1030,
    fade: 34,
    from: [.76, .45],
    to: [.71, .46],
    alternatives: [
      [.23, .435],
      [.77, .515],
      [.25, .515],
    ],
    tone: "light",
    strength: .61,
  },
];
