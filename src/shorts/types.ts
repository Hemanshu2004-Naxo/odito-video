// Data model for vertical gaming Shorts cut from a long stream.
// All times inside a clip are in SECONDS OF THE CLIP SOURCE FILE
// (public/shorts/<id>.mp4, which is itself cut from the original stream at `streamStart`).

export type Segment = {
  from: number; // source seconds
  to: number; // source seconds
  speed?: number; // 1 = normal, 0.5 = slow motion, 1.5 = speed ramp
  captions?: boolean; // default true; false for a cold-open teaser that repeats later
  flashIn?: boolean; // white flash cut into this segment
  label?: string; // list item header that starts at this segment and stays until the next label, e.g. "HIT THE GYM"
};

export type ZoomKey = { t: number; scale: number; x?: number; y?: number }; // x/y: focus 0..1 inside the gameplay crop
export type Word = { s: number; e: number; w: string; hl?: boolean };

export type ShortClip = {
  id: string;
  title: string;
  streamStart: number; // seconds in the original stream where the source file starts
  srcW: number;
  srcH: number;
  // gameplay crop in source pixels (square-ish, keeps minimap/facecam out)
  crop: { x: number; y: number; w: number; h: number };
  cropPan?: { t: number; x: number }[]; // optional horizontal pan of the crop over time (source px)
  facecam: { x: number; y: number; w: number; h: number };
  hook: string; // big text over the first seconds
  hookAccent?: string; // word(s) inside hook to colour
  label?: string; // small persistent top label, e.g. "GTA VI"
  segments: Segment[];
  zooms: ZoomKey[];
  shakes: number[]; // source seconds of impacts
  words: Word[];
  endCard?: string;
};
