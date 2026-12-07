/**
 * Brand palette, mirrored in src/app/globals.css (a test keeps them in sync).
 * Components must use the CSS variables / Tailwind classes, never these hex
 * values directly. They live here so contrast can be tested.
 */
export const PALETTE = {
  "green-950": "#052E1F",
  "green-900": "#0A3D2A",
  "green-800": "#0F5238",
  "green-700": "#146B47",
  "green-600": "#1B8458",
  "green-500": "#2A9D6B",
  "green-100": "#DDF1E6",
  "green-50": "#F1F9F4",
  "gold-700": "#8A6400",
  "gold-600": "#B07F00",
  "gold-500": "#D9A520",
  "gold-400": "#E8BD4A",
  "gold-100": "#FBF0CF",
  "gold-50": "#FEF9E7",
  ink: "#121A16",
  "ink-muted": "#5B6660",
  line: "#DCE3DE",
  surface: "#FFFFFF",
  page: "#F7F9F6",
  danger: "#B3261E",
  "danger-bg": "#FCE8E6",
  // dark mode
  "dark-page": "#07140E",
  "dark-surface": "#0C2018",
  "dark-text": "#EAF3EE",
} as const;

export type PaletteKey = keyof typeof PALETTE;

function channel(c: number) {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function luminance(hex: string): number {
  const n = parseInt(hex.replace("#", ""), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

export function contrast(fg: string, bg: string): number {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}

export interface PairSpec {
  fg: PaletteKey;
  bg: PaletteKey;
  /** minimum ratio: 4.5 text, 3 large text / UI */
  min: number;
  use: string;
}

/** Documented, allowed text/background pairings. */
export const ALLOWED_PAIRS: PairSpec[] = [
  { fg: "surface", bg: "green-700", min: 4.5, use: "Primary button" },
  { fg: "surface", bg: "green-900", min: 4.5, use: "Hero, sidebar" },
  { fg: "gold-400", bg: "green-900", min: 4.5, use: "Accent text on dark" },
  { fg: "gold-500", bg: "green-900", min: 4.5, use: "Accent text on dark" },
  { fg: "green-950", bg: "gold-500", min: 4.5, use: "Gold button and badge" },
  { fg: "gold-700", bg: "surface", min: 4.5, use: "Gold text on light" },
  { fg: "ink", bg: "surface", min: 4.5, use: "Body" },
  { fg: "ink", bg: "page", min: 4.5, use: "Body on page" },
  { fg: "ink-muted", bg: "surface", min: 4.5, use: "Secondary text" },
  { fg: "ink-muted", bg: "page", min: 4.5, use: "Secondary text on page" },
  { fg: "ink", bg: "green-50", min: 4.5, use: "Zebra rows" },
  { fg: "ink", bg: "green-100", min: 4.5, use: "Selected rows" },
  { fg: "green-800", bg: "green-100", min: 4.5, use: "Soft badge" },
  { fg: "danger", bg: "surface", min: 4.5, use: "Error text" },
  { fg: "danger", bg: "danger-bg", min: 4.5, use: "Error banner" },
  { fg: "gold-700", bg: "gold-100", min: 4.5, use: "Attention badge" },
  { fg: "green-700", bg: "surface", min: 4.5, use: "Links" },
  { fg: "surface", bg: "green-600", min: 3, use: "Large text and icons only" },
  { fg: "dark-text", bg: "dark-page", min: 4.5, use: "Dark body" },
  { fg: "dark-text", bg: "dark-surface", min: 4.5, use: "Dark cards" },
  { fg: "gold-400", bg: "dark-surface", min: 4.5, use: "Dark accent" },
  { fg: "gold-400", bg: "dark-page", min: 4.5, use: "Dark accent" },
];

/** Pairings that must never be used for text. */
export const FORBIDDEN_PAIRS: { fg: PaletteKey; bg: PaletteKey }[] = [
  { fg: "gold-500", bg: "surface" },
];
