import { Composition } from "remotion";
import { AuditVideo as WorkingVideo } from "./WorkingVideo";
import { OditoShowreel } from "./showreel/OditoShowreel";
import { TOTAL_FRAMES as SHOWREEL_FRAMES, FPS as SHOWREEL_FPS } from "./showreel/theme";
// import { TOTAL_DURATION_FRAMES } from "./utils/timingUtils"; // DEPRECATED - Use dynamic duration
import { loadFont as loadSyne } from "@remotion/google-fonts/Syne";
import { loadFont as loadJetBrains } from "@remotion/google-fonts/JetBrainsMono";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import React from "react";
import { GamingShort } from "./shorts/GamingShort";
import { AtoZ } from "./atoz/AtoZ";
import { TOTAL_FRAMES as ATOZ_FRAMES, FPS as ATOZ_FPS } from "./atoz/theme";
import { CLIPS } from "./shorts/clips";
import { ReportVideo, calculateReportMetadata } from "./report/video/ReportVideo";
import { ContactSheet, calculateSheetMetadata } from "./report/video/ContactSheet";
import { PromoVideo, calculatePromoMetadata, type PromoProps } from "./report/promo/PromoVideo";
import type { ReportProps } from "./report/video/timeline";
import reportDefaultData from "./report/fixtures/asg.data.json";
import { totalFramesOf, FPS as SHORT_FPS, W as SHORT_W, H as SHORT_H } from "./shorts/timeline";
import { HomepageAuditV2, calculateHomepageV2Metadata } from "./homepage-v2/video/HomepageAuditV2";
import { homepageVideoProps } from "./homepage-v2/video/props";
import homepageSample from "./homepage-v2/fixtures/naxonify.real.json";
import { WeeklyTasksVideo, weeklyDuration } from "./weekly/WeeklyTasksVideo";
import { WEEKLY_PREVIEW_SLIDES } from "./weekly/previewSlides";
import type { WeeklySlide } from "./weekly/shared";

// Load fonts for all compositions
const loadFonts = async () => {
  try {
    // loadFont(style, options): the style comes first. Passing the options object as the first argument made Remotion read it as a
    // style name ("JetBrains Mono does not have a style [object Object]") on every render tab.
    // Latin letters only: every video here is English, and the full font set was 46-58 downloads per font per render tab.
    const quiet = { subsets: ["latin" as const], ignoreTooManyRequestsWarning: true };
    await Promise.all([
      loadSyne("normal", quiet).waitUntilDone(),
      loadJetBrains("normal", quiet).waitUntilDone(),
      loadInter("normal", quiet).waitUntilDone(),
    ]);
    console.log('✅ Fonts loaded successfully');
  } catch (error) {
    console.warn('⚠️ Font loading failed:', error);
  }
};
loadFonts();

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="AuditVideo"
        component={WorkingVideo}
        // durationInFrames will be set dynamically from worker input
        // Use a reasonable default for development (61.6 seconds = 1478 frames at 24 FPS)
        durationInFrames={1478}
        fps={24} // 🚀 PERFORMANCE: Reduced from 30 to 24 FPS for 20% faster rendering
        width={1920}
        height={1080}
        defaultProps={{
          audioUrl: '',
          projectId: '',
          slidesWithAudio: [],      // ✅ FIXED: Correct key matching worker
          durationInFrames: 1478,   // Dynamic duration from worker
          totalDuration: 61.6       // Dynamic total duration in seconds from worker
        }}
      />

      {/* Experimental motion-graphics showreel built from real Odito screens (src/showreel). */}
      <Composition
        id="OditoShowreel"
        component={OditoShowreel}
        durationInFrames={SHOWREEL_FRAMES}
        fps={SHOWREEL_FPS}
        width={1920}
        height={1080}
      />

      {/* "From A to Z" — Amazon spec ad built in code (src/atoz). Not affiliated with Amazon. */}
      {/* Per-project report video (src/report). Props come from `npm run report -- --project <id>`. */}
      <Composition
        id="ReportVideo"
        component={ReportVideo}
        calculateMetadata={calculateReportMetadata}
        fps={30}
        width={1920}
        height={1080}
        durationInFrames={150}
        defaultProps={{ format: "16x9", data: reportDefaultData as unknown as ReportProps["data"], topics: [], scenes: [], voiced: false, watermark: false } satisfies ReportProps}
      />
      {/* Poster-style promo report (`--style promo`). 16:9 only until the owner approves it. */}
      <Composition id="ReportPromo" component={PromoVideo} calculateMetadata={calculatePromoMetadata} fps={30} width={1920} height={1080} durationInFrames={30}
        defaultProps={{ scenes: [], total: 30, sfx: [], voiced: false, watermark: false } satisfies PromoProps} />
      {/* Homepage audit video v2 (src/homepage-v2). The worker passes real props; the default is the saved naxonify.in audit. */}
      <Composition id="HomepageAuditV2" component={HomepageAuditV2} calculateMetadata={calculateHomepageV2Metadata} fps={30} width={1920} height={1080} durationInFrames={30}
        defaultProps={homepageVideoProps(homepageSample.snapshot, homepageSample.auditId)} />
      {/* Weekly Tasks video (src/weekly): intro, one scene per task on the board, wrap-up. Length = the per-slide audio. */}
      <Composition id="WeeklyTasksVideo" component={WeeklyTasksVideo} fps={24} width={1920} height={1080} durationInFrames={240}
        calculateMetadata={({ props }) => ({ durationInFrames: weeklyDuration((props.slidesWithAudio || []) as WeeklySlide[], (props.fps as number) || 24) || 240 })}
        defaultProps={{ slidesWithAudio: WEEKLY_PREVIEW_SLIDES, fps: 24 }} />
      <Composition id="ReportContactSheet" component={ContactSheet} calculateMetadata={calculateSheetMetadata} fps={30} width={1000} height={600} durationInFrames={1}
        defaultProps={{ title: "", images: [], cols: 3, tw: 640, th: 360 }} />
      <Composition id="AtoZ-16x9" component={AtoZ} durationInFrames={ATOZ_FRAMES} fps={ATOZ_FPS} width={1920} height={1080} />
      <Composition id="AtoZ-9x16" component={AtoZ} durationInFrames={ATOZ_FRAMES} fps={ATOZ_FPS} width={1080} height={1920} />

      {/* Vertical gaming Shorts cut from a stream (src/shorts, sources in public/shorts). */}
      {CLIPS.map((clip) => (
        <Composition
          key={clip.id}
          id={`Short-${clip.id}`}
          component={GamingShort}
          durationInFrames={totalFramesOf(clip)}
          fps={SHORT_FPS}
          width={SHORT_W}
          height={SHORT_H}
          defaultProps={{ clip }}
        />
      ))}
    </>
  );
};
