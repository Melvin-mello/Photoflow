/**
 * Single source of truth for the product's identity.
 * Rename the product here (and in index.html / public/manifest.webmanifest).
 */
export const BRAND = {
  name: "Lumora",
  tagline: "Make every photo feel finished.",
  description:
    "Lumora is the all-in-one photo editor, collage maker and social media design studio. Edit, retouch, resize and share in seconds.",
  domain: "lumora.example",
  url: "https://lumora.example",
  supportEmail: "hello@lumora.example",
  pressEmail: "press@lumora.example",
  twitter: "@lumoraapp",
  storagePrefix: "lumora",
  company: "Lumora Labs, Inc.",
  address: "400 Aperture Way, Suite 12, Portland, OR 97205",
} as const;

export const storageKey = (key: string): string => `${BRAND.storagePrefix}.${key}`;
