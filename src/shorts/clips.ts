import type { ShortClip, Word } from "./types";
import wordsJson from "./words.generated.json";
import lifelistJson from "./lifelist.generated.json";

const lifelist = lifelistJson as { segments: ShortClip["segments"]; zooms: ShortClip["zooms"] };

// Source: C:\Users\HP\Downloads\videoplayback.mp4 (640x356, 2h05m GTA VI stream, Hindi commentary).
// Captions = Whisper (medium) English translation of the streamer's Hindi + English game lines,
// with light corrections that keep the meaning. Source files are cut into public/shorts/<id>.mp4
// starting at `streamStart` (seconds in the original stream).

const SRC = { srcW: 640, srcH: 356 };
const FACECAM = { x: 514, y: 43, w: 116, h: 71 };
const SQUARE = { x: 142, y: 0, w: 356, h: 356 }; // centre square: keeps minimap (left) and facecam (right) out

const all = wordsJson as Record<string, Word[]>;

type Fix = { at?: [number, number]; from: string; to: string };

const bareOf = (s: string) => s.replace(/[^\p{L}\p{N}']/gu, "").toLowerCase();

const prep = (id: string, fixes: Fix[], highlight: string[], drop: [number, number][] = []): Word[] =>
  (all[id] || [])
    .filter((w) => !drop.some(([a, b]) => w.s >= a && w.s < b))
    .map((w) => {
      let text = w.w;
      for (const f of fixes) {
        if (f.at && (w.s < f.at[0] || w.s >= f.at[1])) continue;
        if (bareOf(text) === f.from.toLowerCase()) text = text.replace(/[\p{L}\p{N}']+/u, f.to);
      }
      return { ...w, w: text, hl: highlight.includes(bareOf(text)) };
    })
    .filter((w) => w.w.trim().length > 0);

export const CLIPS: ShortClip[] = [
  {
    id: "robbery",
    title: "Lucia's robbery goes horribly wrong",
    streamStart: 590,
    ...SRC,
    crop: SQUARE,
    facecam: FACECAM,
    hook: "SHE ROBBED THE CASH STORE… THEN THIS HAPPENED",
    hookAccent: "THEN THIS HAPPENED",
    segments: [
      { from: 99.0, to: 101.6, speed: 0.5, captions: false }, // cold open: the tackle
      { from: 36.5, to: 43.8, flashIn: true }, // grabbing the cash
      { from: 47.0, to: 55.2 }, // guard jumps her
      { from: 58.8, to: 62.4 }, // alarm
      { from: 73.0, to: 80.9, flashIn: true }, // run
      { from: 95.5, to: 99.8 },
      { from: 99.8, to: 102.3, speed: 0.6 }, // tackle, slow-mo
      { from: 102.3, to: 108.9 }, // payoff
    ],
    zooms: [
      { t: 36.5, scale: 1.0 },
      { t: 43.8, scale: 1.1 },
      { t: 47.0, scale: 1.05 },
      { t: 48.6, scale: 1.3, x: 0.5, y: 0.55 },
      { t: 55.0, scale: 1.12 },
      { t: 73.0, scale: 1.0 },
      { t: 95.5, scale: 1.05 },
      { t: 100.0, scale: 1.4, x: 0.45, y: 0.6 },
      { t: 103.0, scale: 1.18 },
      { t: 108.9, scale: 1.08 },
    ],
    shakes: [47.2, 48.5, 50.7, 100.1, 101.7],
    words: prep(
      "robbery",
      [
        { from: "laser", to: "taser" },
        { from: "straight", to: "tight" },
        { at: [58, 63], from: "is", to: "went" },
        { at: [58, 63], from: "saved", to: "off" },
      ],
      ["money", "quickly", "enough", "hitting", "beat", "alarm", "trouble", "police", "run", "crazy", "dangerous", "taser"],
      [[51.0, 52.6]],
    ),
    endCard: "FOLLOW FOR PART 2",
  },
  {
    id: "ammunation",
    title: "They picked a fight with the wrong guy",
    streamStart: 3245,
    ...SRC,
    crop: SQUARE,
    facecam: FACECAM,
    hook: "THEY JUMPED HIM OUTSIDE THE GUN STORE",
    hookAccent: "GUN STORE",
    segments: [
      { from: 22.0, to: 23.6, speed: 0.5, captions: false }, // cold open: shotgun blast
      { from: 6.5, to: 10.0, flashIn: true }, // only $57 left
      { from: 11.8, to: 21.9 }, // truck pulls up, confrontation
      { from: 21.9, to: 23.6, speed: 0.6 }, // shotgun, slow-mo
      { from: 23.6, to: 31.0 }, // "Uncle are you crazy"
      { from: 32.0, to: 34.8 },
      { from: 41.7, to: 44.4 }, // "you guys came to give me money"
      { from: 65.8, to: 74.8, flashIn: true }, // stuffs him in the truck
    ],
    zooms: [
      { t: 6.5, scale: 1.0 },
      { t: 11.8, scale: 1.0 },
      { t: 18.5, scale: 1.15, x: 0.5, y: 0.5 },
      { t: 21.9, scale: 1.2 },
      { t: 22.6, scale: 1.42, x: 0.5, y: 0.5 },
      { t: 24.5, scale: 1.15 },
      { t: 31.0, scale: 1.05 },
      { t: 65.8, scale: 1.0 },
      { t: 72.0, scale: 1.25, x: 0.45, y: 0.6 },
    ],
    shakes: [19.4, 22.3, 24.6, 25.4],
    words: prep(
      "ammunation",
      [{ from: "fill", to: "stuff" }],
      ["kill", "crazy", "shotgun", "manners", "money", "57", "car", "robbery"],
      [[26.25, 26.55]], // Whisper duplicated "Uncle are you crazy" in a 0.2 s segment
    ),
    endCard: "FOLLOW FOR MORE GTA VI",
  },
  {
    id: "seaplane",
    title: "Gunfight escape by seaplane",
    streamStart: 1440,
    ...SRC,
    crop: SQUARE,
    facecam: FACECAM,
    hook: "SHOOT YOUR WAY OUT… OR FLY",
    hookAccent: "OR FLY",
    segments: [
      { from: 136.0, to: 139.5, captions: false }, // cold open: the plane climbing
      { from: 5.9, to: 11.0, flashIn: true }, // run
      { from: 44.3, to: 48.6 }, // first takedown
      { from: 72.5, to: 81.0 }, // "die quietly... doing all the acting"
      { from: 97.3, to: 104.0 },
      { from: 111.2, to: 117.8 }, // sprint to the plane
      { from: 133.4, to: 141.6, flashIn: true }, // takeoff
      { from: 142.4, to: 146.0 }, // what a view
    ],
    zooms: [
      { t: 5.9, scale: 1.0 },
      { t: 44.3, scale: 1.1 },
      { t: 45.2, scale: 1.3, x: 0.5, y: 0.45 },
      { t: 48.6, scale: 1.1 },
      { t: 72.5, scale: 1.15 },
      { t: 81.0, scale: 1.0 },
      { t: 97.3, scale: 1.0 },
      { t: 117.8, scale: 1.12 },
      { t: 133.4, scale: 1.0 },
      { t: 141.6, scale: 1.12 },
      { t: 146.0, scale: 1.0 },
    ],
    shakes: [45.1, 72.6],
    words: prep(
      "seaplane",
      [
        { from: "doney", to: "Donnie" },
        { from: "doneys", to: "Donnie's" },
        { from: "doney's", to: "Donnie's" },
      ],
      ["run", "die", "god", "acting", "plane", "takeoff", "escaped", "shut", "view"],
    ),
    endCard: "FOLLOW FOR MORE GTA VI",
  },
  {
    id: "planecrash",
    title: "He found a crashed plane… then its owners came back",
    streamStart: 5555,
    ...SRC,
    crop: SQUARE,
    facecam: FACECAM,
    hook: "HE FOUND A CRASHED PLANE… THEN THE OWNERS CAME BACK",
    hookAccent: "THE OWNERS CAME BACK",
    segments: [
      { from: 64.0, to: 67.0, captions: false }, // cold open: the burning wreck
      { from: 29.6, to: 36.1, flashIn: true }, // reaches the crash site
      { from: 46.3, to: 55.6 }, // someone is screaming
      { from: 70.6, to: 77.4 }, // something lying there… cocaine
      { from: 87.3, to: 97.0, flashIn: true }, // someone has come — run, Jason
      { from: 110.0, to: 118.1 }, // they've seen me, no gun
      { from: 133.6, to: 139.3 }, // payoff: very expensive
    ],
    zooms: [
      { t: 64.0, scale: 1.15, x: 0.5, y: 0.5 },
      { t: 67.0, scale: 1.0 },
      { t: 29.6, scale: 1.0 },
      { t: 36.1, scale: 1.12 },
      { t: 46.3, scale: 1.0 },
      { t: 55.6, scale: 1.2, x: 0.5, y: 0.6 },
      { t: 70.6, scale: 1.1 },
      { t: 75.0, scale: 1.35, x: 0.5, y: 0.6 },
      { t: 77.4, scale: 1.2 },
      { t: 87.3, scale: 1.0 },
      { t: 92.5, scale: 1.25, x: 0.5, y: 0.5 },
      { t: 97.0, scale: 1.05 },
      { t: 133.6, scale: 1.0 },
      { t: 139.3, scale: 1.12 },
    ],
    shakes: [74.7, 92.3],
    words: prep(
      "planecrash",
      [],
      ["plane", "crash", "fire", "screaming", "help", "cocaine", "run", "gun", "money", "expensive", "jason"],
      [[77.4, 80.7]], // unclear translation ("four moons")
    ),
    endCard: "FOLLOW FOR PART 2",
  },
  {
    id: "dockchase",
    title: "He messed with Jason… and ended up in the ocean",
    streamStart: 6325,
    ...SRC,
    crop: SQUARE,
    facecam: FACECAM,
    hook: "HE MESSED WITH JASON… AND ENDED UP IN THE OCEAN",
    hookAccent: "IN THE OCEAN",
    segments: [
      { from: 66.0, to: 68.5, speed: 0.6, captions: false }, // cold open: fight in the water
      { from: 3.6, to: 13.4, flashIn: true }, // "you'll get beaten up now"
      { from: 21.5, to: 31.2 }, // "I'll throw you in the river", the dog, the shove
      { from: 57.7, to: 68.6, flashIn: true }, // jumps in: "not Tommy Vercetti"
      { from: 76.6, to: 84.5 }, // the cap
      { from: 98.4, to: 109.1 }, // "quietly at home… 8 dollars"
    ],
    zooms: [
      { t: 66.0, scale: 1.3, x: 0.5, y: 0.55 },
      { t: 68.5, scale: 1.1 },
      { t: 3.6, scale: 1.0 },
      { t: 13.4, scale: 1.1 },
      { t: 21.5, scale: 1.0 },
      { t: 28.3, scale: 1.3, x: 0.5, y: 0.55 },
      { t: 31.2, scale: 1.1 },
      { t: 57.7, scale: 1.0 },
      { t: 64.5, scale: 1.25, x: 0.5, y: 0.6 },
      { t: 68.6, scale: 1.1 },
      { t: 76.6, scale: 1.05 },
      { t: 98.4, scale: 1.0 },
      { t: 104.0, scale: 1.25, x: 0.5, y: 0.6 },
      { t: 109.1, scale: 1.1 },
    ],
    shakes: [28.6, 64.6, 66.6, 104.2],
    words: prep(
      "dockchase",
      [
        { from: "varsity", to: "Vercetti" },
        { from: "vercetty", to: "Vercetti" },
      ],
      ["beaten", "river", "doggy", "dog", "swim", "vercetti", "cap", "quietly", "money", "dollars"],
    ),
    endCard: "FOLLOW FOR MORE GTA VI",
  },
  {
    // list Short spliced from 13 stream ranges by scripts/shorts-list-build.mjs (see that file for stream times)
    id: "lifelist",
    title: "7 real-life things you can do in GTA 6",
    streamStart: 0,
    ...SRC,
    crop: SQUARE,
    facecam: FACECAM,
    hook: "7 REAL LIFE THINGS YOU CAN DO IN GTA 6",
    hookAccent: "REAL LIFE",
    segments: lifelist.segments,
    zooms: lifelist.zooms,
    shakes: [],
    words: prep(
      "lifelist",
      [],
      ["nice", "snake", "rat", "pet", "rats", "scrub", "yuck", "sink", "fixed", "lucia", "house", "green", "paint", "painted", "perfectly", "resprayed", "beautiful", "yellow"],
    ),
    endCard: "WHICH ONE WOULD YOU DO FIRST?",
  },
];
