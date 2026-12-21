/**
 * Shared timing table: the scenes animate on these frames AND the sound effects are placed on them, so picture and
 * sound can't drift apart. Frames are scene-relative at 30 fps; 15 frames = one beat at 120 BPM. Big moments sit on
 * whole beats (15, 30, 45…).
 */
import type { PromoScene } from "./plan";

export const T = 9; // transition length (300 ms)
export const LEAD = 6; // voice starts this many frames into its scene

export const B = {
  intro: { logo: 2, name: 14, sub: 26, mark: 45, shine: 34 },
  brand: { card: 0, head: 6, hl: 22, stamp: 30 },
  visits: { toast: 0, draw: 10, drawDur: 40, count: 45, countDur: 30, pulse: 75 },
  lostDeep: { grow: 4, fall: 30, fallGap: 4, bubble: 75, panIn: 20, panOut: 30 },
  pageOne: { rise: 4, count: 12, countDur: 33, pill: 45, glow: 45, head: 14 },
  scores: { head: 0, first: 12, gap: 12, shake: 75, bubble: 75 },
  speed: { head: 0, phone: 4, count: 10, target: 2.5 },
  competitor: { head: 0, race: 15, raceDur: 45, bubble: 64 },
  quickWins: { head: 0, headOut: 14, items: 30, click0: 48, clickGap: 18 },
  outro: { head: 0, button: 16, cursor: 24, click: 60 },
  end: { logo: 0, shine: 20, domain: 14 },
} as const;

/** Which transition brings each scene in (200–400 ms). "cut" = match cut (same layout across the cut). */
export type TransitionKind = "none" | "zoom" | "whip" | "mask" | "wipe" | "flip" | "cut";
export const ENTRY: Record<PromoScene["id"], TransitionKind> = {
  intro: "none", brand: "zoom", visits: "whip", lostDeep: "mask", pageOne: "cut", scores: "wipe", speed: "whip",
  competitor: "flip", quickWins: "zoom", outro: "mask", end: "zoom",
};

export type Sfx = "whoosh" | "pop" | "click" | "tick" | "impact" | "riser" | "sparkle";
export interface SfxEvent { at: number; sfx: Sfx; vol: number }

/** Scene-relative sound effects (subtle; mixed under the voice). `dur` = scene length in frames. */
export function sfxFor(s: PromoScene, dur: number): SfxEvent[] {
  const e: SfxEvent[] = [];
  const ticks = (from: number, len: number, every = 4, vol = 0.12) => { for (let f = from; f < from + len; f += every) e.push({ at: f, sfx: "tick", vol }); };
  switch (s.id) {
    case "intro": e.push({ at: B.intro.logo + 6, sfx: "pop", vol: 0.35 }, { at: B.intro.shine, sfx: "sparkle", vol: 0.25 }, { at: dur - 30, sfx: "riser", vol: 0.3 }); break;
    case "brand": e.push({ at: B.brand.card, sfx: "whoosh", vol: 0.25 }, { at: B.brand.stamp, sfx: "impact", vol: 0.45 }, { at: B.brand.stamp, sfx: "sparkle", vol: 0.3 }); break;
    case "visits": e.push({ at: B.visits.toast + 3, sfx: "pop", vol: 0.35 }); ticks(B.visits.count, B.visits.countDur); e.push({ at: B.visits.pulse, sfx: "impact", vol: 0.3 }); break;
    case "lostDeep": e.push({ at: B.lostDeep.fall, sfx: "whoosh", vol: 0.18 }, { at: B.lostDeep.bubble, sfx: "pop", vol: 0.32 }); break;
    case "pageOne": ticks(B.pageOne.count, B.pageOne.countDur); e.push({ at: B.pageOne.pill, sfx: "pop", vol: 0.32 }); break;
    case "scores": s.items.forEach((_, i) => e.push({ at: B.scores.first + i * B.scores.gap, sfx: "pop", vol: 0.26 })); e.push({ at: B.scores.bubble, sfx: "pop", vol: 0.3 }); break;
    case "speed": { const n = Math.ceil(s.value * 30); ticks(B.speed.count, n, 15, 0.2); e.push({ at: B.speed.count + n, sfx: "impact", vol: 0.28 }); break; }
    case "competitor": e.push({ at: B.competitor.race, sfx: "whoosh", vol: 0.22 }); ticks(B.competitor.race + 6, B.competitor.raceDur - 6, 5, 0.1); e.push({ at: B.competitor.bubble, sfx: "pop", vol: 0.32 }); break;
    case "quickWins": s.items.forEach((_, i) => e.push({ at: B.quickWins.items + i * 3, sfx: "pop", vol: 0.18 }, { at: B.quickWins.click0 + i * B.quickWins.clickGap, sfx: "click", vol: 0.4 })); break;
    case "outro": e.push({ at: B.outro.button, sfx: "pop", vol: 0.3 }, { at: B.outro.click, sfx: "click", vol: 0.45 }, { at: dur - 24, sfx: "riser", vol: 0.25 }); break;
    case "end": e.push({ at: 0, sfx: "impact", vol: 0.3 }, { at: B.end.shine, sfx: "sparkle", vol: 0.25 }); break;
  }
  if (ENTRY[s.id] === "whip" || ENTRY[s.id] === "zoom" || ENTRY[s.id] === "flip") e.push({ at: -4, sfx: "whoosh", vol: 0.22 });
  return e;
}
