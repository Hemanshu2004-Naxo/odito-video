import { loadFont } from "@remotion/google-fonts/Manrope";
import type { Grade } from "../rules/thresholds";

export const { fontFamily: MANROPE } = loadFont("normal", { weights: ["400", "500", "600", "700", "800"], subsets: ["latin"], ignoreTooManyRequestsWarning: true });

export const C = {
  navy: "#0B1B4D",
  navyDeep: "#071236",
  navyLine: "rgba(255,255,255,0.10)",
  ink: "#0B1B4D",
  inkSoft: "#4A5578",
  inkMute: "#8A93AE",
  white: "#FFFFFF",
  card: "#FFFFFF",
  cardGrey: "#E9ECF3",
  good: "#16A34A",
  great: "#0E9F6E",
  warn: "#F59E0B",
  bad: "#E11D48",
  info: "#3B6CF6",
  grey: "#9AA3BC",
  track: "#EEF1F7",
} as const;

export const toneOf = (g: Grade): string =>
  g === "great" ? C.great : g === "good" ? C.good : g === "needs_work" ? C.warn : g === "poor" ? C.bad : C.grey;

export const TABULAR = { fontVariantNumeric: "tabular-nums" as const, fontFeatureSettings: '"tnum" 1' };

/** Safe area margins (title-safe ~5%). */
export const SAFE = { x: 96, y: 60 };
export const SIDEBAR_W = 300;
export const SUB_H = 150;
