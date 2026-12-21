// Odito showreel design tokens. Colours sampled from public/brand/odito-logo-on-dark.png;
// surfaces match the dark app shell in frontend (black canvas, near-black cards).
export const brand = {
  green: "#2EDB99",
  violet: "#A97EF4",
  indigo: "#7286F6",
  cyan: "#1FBFD5",
  red: "#F43F5E",
  amber: "#F5A524",
  ink: "#000000",
  bg: "#040406",
  surface: "#0B0B0F",
  line: "rgba(255,255,255,0.07)",
  lineHi: "rgba(255,255,255,0.16)",
  text: "#F4F5F8",
  muted: "#7C8197",
} as const;

// Logo quadrant order: top-left, top-right, bottom-right, bottom-left.
export const QUAD = [brand.violet, brand.green, brand.cyan, brand.indigo] as const;

export const FONT = "'Odito Sans', 'DM Sans', system-ui, sans-serif";
export const MONO = "'JetBrains Mono', ui-monospace, monospace";

export const FPS = 30;
export const BPM = 120;
export const BEAT = (60 / BPM) * FPS; // 15 frames
export const BAR = BEAT * 4; // 60 frames

// Scene timeline in frames. Every boundary sits on the beat grid so cuts land on kicks.
export const T = {
  hook: { from: 0, dur: 120 },
  logo: { from: 120, dur: 120 },
  beyond: { from: 240, dur: 150 },
  platform: { from: 390, dur: 240 },
  audit: { from: 630, dur: 300 },
  offpage: { from: 930, dur: 180 },
  ai: { from: 1110, dur: 360 },
  action: { from: 1470, dur: 180 },
  connect: { from: 1650, dur: 90 },
  finale: { from: 1740, dur: 240 },
} as const;

export const TOTAL_FRAMES = 1980;
