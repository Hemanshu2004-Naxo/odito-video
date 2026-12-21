/**
 * "From A to Z" — Amazon spec ad, built entirely in code. Not affiliated with Amazon.
 * One continuous shot, 21.2 s @ 60 fps. Same component renders 16:9 and a real 9:16 re-layout.
 */
import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont } from "@remotion/google-fonts/Inter";
import { Finish, Stage } from "./Stage";
import { SceneLogoPhone } from "./SceneLogoPhone";
import { SceneCity } from "./SceneCity";
import { SceneDoor } from "./SceneDoor";
import { SceneType } from "./SceneType";
import { FPS, layoutOf } from "./theme";
import { NARRATION } from "./narration.generated";
import { SCORE_FILE } from "./score.generated";

const inter = loadFont("normal", { weights: ["400", "500", "600", "700", "800"], subsets: ["latin"], ignoreTooManyRequestsWarning: true });

export const AtoZ: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = frame / FPS;
  const L = layoutOf(width, height);
  const stageGlow = t > 7.1 && t < 13.3 ? 0.4 : 1;

  return (
    <AbsoluteFill style={{ background: "#070707", overflow: "hidden" }}>
      <Stage t={t} L={L} glow={stageGlow} />
      {t < 7.3 && <SceneLogoPhone t={t} L={L} />}
      {t >= 7.0 && t < 10.15 && <SceneCity t={t} L={L} />}
      {t >= 9.8 && t < 13.5 && <SceneDoor t={t} L={L} />}
      {t >= 13.15 && <SceneType t={t} L={L} fontsReady={inter.waitUntilDone()} />}
      <Finish frame={frame} />

      {/* atoz-mix.wav already contains music + SFX + the voice-over (scripts/atoz-score.mjs). */}
      {SCORE_FILE ? (
        <Audio src={staticFile(SCORE_FILE)} volume={1} />
      ) : (
        NARRATION.map((n) => (
          <Sequence key={n.id} from={Math.round(n.from * FPS)} durationInFrames={Math.ceil(n.dur * FPS) + 6}>
            <Audio src={staticFile(n.file)} volume={n.gain} />
          </Sequence>
        ))
      )}
    </AbsoluteFill>
  );
};
