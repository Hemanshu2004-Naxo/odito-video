import type { FC, ReactNode } from "react";
import { useMemo } from "react";
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

import { buildSlideTiming, totalFrames } from "./timing";
import { Backdrop, C, Captions, FONT, clamp, type WeeklySlide, type WeeklyTasksVideoProps, type WeeklyIntroData, type WeeklyTaskData, type WeeklyOutroData } from "./shared";
import { WeeklyIntroScene } from "./WeeklyIntroScene";
import { WeeklyTaskScene } from "./WeeklyTaskScene";
import { WeeklyOutroScene } from "./WeeklyOutroScene";

/**
 * Scene transition over the shared backdrop: the outgoing scene drifts up, blurs and
 * fades; the incoming one settles from a slight zoom while its cards pop in.
 */
const SceneTransition: FC<{ durationInFrames: number; isLast: boolean; skipEnter?: boolean; skipLeave?: boolean; children: ReactNode }> = ({
  durationInFrames: d, isLast, skipEnter, skipLeave, children,
}) => {
  const frame = useCurrentFrame();
  const enter = skipEnter ? 1 : interpolate(frame, [0, 12], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const leave = skipLeave ? 0 : interpolate(frame, [d - 12, d - 1], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  const scale = (1.04 - 0.04 * enter) * (1 + 0.03 * leave);
  return (
    <AbsoluteFill style={{
      opacity: enter * (1 - leave),
      transform: `scale(${scale}) translateY(${-30 * leave}px)`,
      filter: `blur(${(1 - enter) * 10 + leave * (isLast ? 0 : 10)}px)`,
    }}>
      {children}
    </AbsoluteFill>
  );
};

function renderScene(slide: WeeklySlide, durationInFrames: number) {
  switch (slide.type) {
    case "weeklyIntro": return <WeeklyIntroScene data={slide.data as unknown as WeeklyIntroData} durationInFrames={durationInFrames} />;
    case "weeklyTask": return <WeeklyTaskScene data={slide.data as unknown as WeeklyTaskData} durationInFrames={durationInFrames} />;
    case "weeklyOutro": return <WeeklyOutroScene data={slide.data as unknown as WeeklyOutroData} durationInFrames={durationInFrames} />;
    default: return null;
  }
}

/** True when two slides are task cards on the same page (the cards carry over, no cut). */
function samePage(a?: WeeklySlide, b?: WeeklySlide): boolean {
  if (!a || !b || a.type !== "weeklyTask" || b.type !== "weeklyTask") return false;
  const pa = (a.data as { pageStart?: number; page?: unknown[] });
  const pb = (b.data as { pageStart?: number; page?: unknown[] });
  return Array.isArray(pa.page) && Array.isArray(pb.page) && pa.pageStart === pb.pageStart;
}

/** Duration (frames) for calculateMetadata — same timing rule as the component. */
export function weeklyDuration(slides: WeeklySlide[], fps: number): number {
  return totalFrames(buildSlideTiming(slides, fps));
}

export const WeeklyTasksVideo: FC<WeeklyTasksVideoProps> = ({ slidesWithAudio = [], fps: propsFps }) => {
  const { fps: configFps } = useVideoConfig();
  const fps = propsFps ?? configFps ?? 24;
  const timings = useMemo(() => buildSlideTiming(slidesWithAudio, fps), [slidesWithAudio, fps]);

  if (slidesWithAudio.length === 0) {
    return (
      <AbsoluteFill style={{ background: C.bg, color: C.text, fontFamily: FONT, alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontSize: 40, fontWeight: 800 }}>No weekly tasks to show</div>
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <Backdrop />
      {timings.map(({ slide, from, durationInFrames, index }) => {
        const s = slide;
        return (
          <Sequence key={index} from={from} durationInFrames={durationInFrames}>
            {s.audio && <Audio src={staticFile(s.audio)} volume={1} endAt={durationInFrames} />}
            <SceneTransition
              durationInFrames={durationInFrames} isLast={index === timings.length - 1}
              skipEnter={samePage(slidesWithAudio[index - 1], s)} skipLeave={samePage(s, slidesWithAudio[index + 1])}
            >
              {renderScene(s, durationInFrames)}
            </SceneTransition>
            <Captions text={s.narration} durationInFrames={durationInFrames} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
