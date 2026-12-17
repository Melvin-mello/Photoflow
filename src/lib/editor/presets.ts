/** Social + print resize presets and platform safe zones. */
export interface SizePreset {
  id: string;
  platform: string;
  name: string;
  width: number;
  height: number;
  /** Safe zone insets as a fraction of the canvas (top, right, bottom, left). */
  safe?: [number, number, number, number];
}

export const SIZE_PRESETS: readonly SizePreset[] = [
  { id: "ig-post", platform: "Instagram", name: "Post (square)", width: 1080, height: 1080 },
  { id: "ig-portrait", platform: "Instagram", name: "Post (portrait 4:5)", width: 1080, height: 1350 },
  { id: "ig-story", platform: "Instagram", name: "Story", width: 1080, height: 1920, safe: [0.13, 0.04, 0.2, 0.04] },
  { id: "ig-reel", platform: "Instagram", name: "Reel cover", width: 1080, height: 1920, safe: [0.1, 0.12, 0.22, 0.04] },
  { id: "ig-profile", platform: "Instagram", name: "Profile photo", width: 320, height: 320 },
  { id: "fb-post", platform: "Facebook", name: "Post", width: 1200, height: 630 },
  { id: "fb-cover", platform: "Facebook", name: "Cover photo", width: 1640, height: 624 },
  { id: "x-post", platform: "X", name: "Post image", width: 1600, height: 900 },
  { id: "x-header", platform: "X", name: "Header", width: 1500, height: 500 },
  { id: "tt-video", platform: "TikTok", name: "Video cover", width: 1080, height: 1920, safe: [0.1, 0.16, 0.25, 0.04] },
  { id: "yt-thumb", platform: "YouTube", name: "Thumbnail", width: 1280, height: 720, safe: [0.05, 0.05, 0.12, 0.05] },
  { id: "yt-banner", platform: "YouTube", name: "Channel art", width: 2560, height: 1440, safe: [0.28, 0.17, 0.28, 0.17] },
  { id: "pin", platform: "Pinterest", name: "Pin (2:3)", width: 1000, height: 1500 },
  { id: "li-post", platform: "LinkedIn", name: "Post", width: 1200, height: 627 },
  { id: "li-banner", platform: "LinkedIn", name: "Banner", width: 1584, height: 396 },
  { id: "snap", platform: "Snapchat", name: "Snap / story", width: 1080, height: 1920, safe: [0.14, 0.04, 0.18, 0.04] },
  { id: "wa-status", platform: "WhatsApp", name: "Status", width: 1080, height: 1920, safe: [0.1, 0.04, 0.14, 0.04] },
  { id: "a4", platform: "Print", name: "A4 (150 dpi)", width: 1240, height: 1754 },
  { id: "letter", platform: "Print", name: "US Letter (150 dpi)", width: 1275, height: 1650 },
  { id: "postcard", platform: "Print", name: "Postcard 6×4 in", width: 1800, height: 1200 },
];

export const PLATFORMS: readonly string[] = Array.from(new Set(SIZE_PRESETS.map((p) => p.platform)));

export const findPreset = (id: string): SizePreset | undefined => SIZE_PRESETS.find((p) => p.id === id);

export const CROP_RATIOS: readonly { id: string; label: string; ratio: number | null }[] = [
  { id: "free", label: "Free", ratio: null },
  { id: "1:1", label: "1:1", ratio: 1 },
  { id: "4:5", label: "4:5", ratio: 4 / 5 },
  { id: "3:4", label: "3:4", ratio: 3 / 4 },
  { id: "2:3", label: "2:3", ratio: 2 / 3 },
  { id: "9:16", label: "9:16", ratio: 9 / 16 },
  { id: "16:9", label: "16:9", ratio: 16 / 9 },
  { id: "3:2", label: "3:2", ratio: 3 / 2 },
  { id: "4:3", label: "4:3", ratio: 4 / 3 },
  { id: "21:9", label: "21:9", ratio: 21 / 9 },
];

export const MAGIC_RESIZE_DEFAULTS: readonly string[] = ["ig-post", "ig-story", "yt-thumb", "pin", "fb-post"];
