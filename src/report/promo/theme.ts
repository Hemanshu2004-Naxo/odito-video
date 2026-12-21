/** Promo style: one family (Manrope), two weights (600 / 800), poster sizes, colour + icon meaning. */
import { loadFont } from "@remotion/google-fonts/Manrope";

export const { fontFamily: FONT } = loadFont("normal", { weights: ["600", "800"], subsets: ["latin"], ignoreTooManyRequestsWarning: true });

/** Dark poster palette. Text colours pass WCAG AA (≥ 4.5:1) on BG.deep / BG.mid. */
export const INK = {
  white: "#FFFFFF",
  soft: "#C9D3F2", // 11:1 on navy
  mute: "#93A0C8", // 6.3:1 on navy
  good: "#34D399", // green = good (9:1)
  bad: "#FF6B85", // red = problem (5.6:1)
  warn: "#FBBF24", // amber = needs work (10:1)
  blue: "#6E93FF", // brand blue = neutral (5.4:1)
  navy: "#0B1B4D",
} as const;

export const BG = { deep: "#040B26", mid: "#0B1B4D", glow: "#1D3A9E" } as const;

/** Odito mark quarter colours (from public/brand/odito-mark-on-dark.png). */
export const MARK = { tl: "#A782F2", tr: "#34DE97", bl: "#7489F5", br: "#22C1D6" } as const;

/** Poster type scale (1920×1080 base; scaled for 9:16 by the layout). */
export const TYPE = { hero: 220, number: 180, headline: 84, sub: 52, caption: 44, label: 38 } as const;

export type Tone = "good" | "bad" | "warn" | "neutral";
export const toneColor = (t: Tone) => (t === "good" ? INK.good : t === "bad" ? INK.bad : t === "warn" ? INK.warn : INK.blue);
/** Arrows/icons so meaning never depends on colour alone. */
export const toneIcon = (t: Tone) => (t === "good" ? "▲" : t === "bad" ? "▼" : t === "warn" ? "!" : "•");
