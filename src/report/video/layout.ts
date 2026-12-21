import React from "react";
import type { ProjectReportData } from "../data/types";
import type { Topic } from "../story/topics";
import { FPS, LEAD, type Placed } from "./timeline";
import { SAFE, SIDEBAR_W, SUB_H } from "./theme";

export interface Layout {
  w: number; h: number; vertical: boolean;
  /** Content box for the scene (inside the safe area, beside the sidebar, above the subtitles). */
  x: number; y: number; cw: number; ch: number;
}

export function layoutFor(w: number, h: number): Layout {
  const vertical = h > w;
  if (vertical) return { w, h, vertical, x: SAFE.x / 2 + 12, y: 250, cw: w - SAFE.x - 24, ch: h - 250 - SUB_H - 260 };
  const x = SIDEBAR_W + 72, y = SAFE.y + 110;
  return { w, h, vertical, x, y, cw: w - x - SAFE.x, ch: h - y - SUB_H - SAFE.y - 10 };
}

export interface SceneProps { spec: Placed; data: ProjectReportData; topics: Topic[]; L: Layout }

/** Frame (relative to the scene) at which cue i starts being spoken. */
export const cueFrame = (spec: Placed, i: number) => LEAD + Math.round((spec.cues[Math.max(0, Math.min(i, spec.cues.length - 1))]?.start ?? 0) * FPS);
/** Frame at which the first cue containing `needle` starts; `fallback` frames when no cue matches. */
export function cueWith(spec: Placed, needle: RegExp, fallback = LEAD): number {
  const i = spec.cues.findIndex((c) => needle.test(c.text));
  return i < 0 ? fallback : cueFrame(spec, i);
}

export const LayoutCtx = React.createContext<Layout | null>(null);
