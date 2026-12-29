/**
 * Single source of truth for the product's identity.
 * Rename the product here (and in index.html / public/manifest.webmanifest).
 */
export const BRAND = {
  name: "Lumorama",
  tagline: "Make every photo feel finished.",
  description:
    "Lumorama is the all-in-one photo editor, collage maker and social media design studio. Edit, retouch, resize and share in seconds.",
  supportEmail: "mainamelvin18@gmail.com",
  pressEmail: "mainamelvin18@gmail.com",
  storagePrefix: "lumora",
  company: "Lumorama",
} as const;

export const storageKey = (key: string): string => `${BRAND.storagePrefix}.${key}`;
