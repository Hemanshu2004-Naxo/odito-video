/** Slide timing for the weekly video: each slide lasts its narration's length (seconds -> frames), back to back. */
export type TimedSlide = { duration: number };
export type SlideTiming<S extends TimedSlide = TimedSlide> = { index: number; from: number; durationInFrames: number; to: number; slide: S };

export function buildSlideTiming<S extends TimedSlide>(slides: S[], fps: number): SlideTiming<S>[] {
  let cursor = 0;
  return slides.map((slide, index) => {
    const durationInFrames = Math.max(1, Math.round((Number(slide.duration) || 0) * fps));
    const timing = { index, from: cursor, durationInFrames, to: cursor + durationInFrames, slide };
    cursor += durationInFrames;
    return timing;
  });
}

export function totalFrames(timings: SlideTiming[]): number {
  return timings.length ? timings[timings.length - 1].to : 0;
}
