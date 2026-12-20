/*
 * Cinematic delivery policy.
 *
 * Decide whether the homepage should use the live footage,
 * a still frame from the same footage, or the original
 * solid interface without creating a video decoder.
 */

export interface DeliveryPreferences {
  highContrast: boolean;
  reducedMotion: boolean;
  reducedTransparency: boolean;
  saveData: boolean;
  deviceMemory?: number;
  videoSupported: boolean;
}

export const deliverySettings = {
  extremeMemoryLimitGiB: 1,
  videoMime: "video/mp4",
  avcMime: 'video/mp4; codecs="avc1.64002a"',
} as const;

export type DeliveryMode =
  "off" | "static" | "motion";

export function chooseDeliveryMode(
  preferences: DeliveryPreferences,
): DeliveryMode {
  if (
    preferences.highContrast ||
    preferences.reducedTransparency
  ) {
    return "off";
  }

  const memory = preferences.deviceMemory;

  const extremelyLimitedMemory =
    typeof memory === "number" &&
    Number.isFinite(memory) &&
    memory > 0 &&
    memory <= deliverySettings.extremeMemoryLimitGiB;

  if (
    preferences.reducedMotion ||
    preferences.saveData ||
    extremelyLimitedMemory ||
    !preferences.videoSupported
  ) {
    return "static";
  }

  return "motion";
}

/*
 * Capability queries only. The probe has no media source,
 * never plays and does not create another active decoder.
 */

let cachedSupport: boolean | undefined;

export function supportsCinematicVideo(): boolean {
  if (cachedSupport !== undefined) {
    return cachedSupport;
  }

  if (typeof document === "undefined") return false;

  try {
    const probe = document.createElement("video");

    if (typeof probe.canPlayType !== "function") {
      cachedSupport = false;
      return false;
    }

    const codec = probe.canPlayType(
      deliverySettings.avcMime,
    );

    const container = probe.canPlayType(
      deliverySettings.videoMime,
    );

    cachedSupport = Boolean(codec || container);
    return cachedSupport;
  } catch {
    cachedSupport = false;
    return false;
  }
}

export function reportedDeviceMemory():
  number | undefined {
  if (typeof navigator === "undefined") {
    return undefined;
  }

  const device = navigator as Navigator & {
    deviceMemory?: number;
  };

  return device.deviceMemory;
}
