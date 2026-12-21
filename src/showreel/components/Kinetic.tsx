import React from "react";
import { useCurrentFrame } from "remotion";
import { brand, FONT } from "../theme";
import { ease, hash, ramp } from "../lib/motion";

// Kinetic typography primitives. All timings are frames relative to the parent Sequence.

export type Reveal = "rise" | "slam" | "letters" | "wipe";

export const Word: React.FC<{
  text: string;
  at: number;
  mode?: Reveal;
  color?: string;
  gradient?: string;
  size: number;
  weight?: number;
  tracking?: number;
  shuffleFrom?: number; // letters jitter ("changing") from this frame for 18 frames
  style?: React.CSSProperties;
}> = ({ text, at, mode = "rise", color = brand.text, gradient, size, weight = 700, tracking = -0.045, shuffleFrom, style }) => {
  const frame = useCurrentFrame();
  const base: React.CSSProperties = {
    fontFamily: FONT,
    fontWeight: weight,
    fontSize: size,
    lineHeight: 0.92,
    letterSpacing: `${tracking}em`,
    color,
    whiteSpace: "pre",
    display: "inline-block",
    ...(gradient
      ? { backgroundImage: gradient, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }
      : {}),
  };

  if (mode === "slam") {
    const t = ramp(frame, at, at + 9, 0, 1, ease.outExpo);
    const s = 1 + (1 - t) * 0.55;
    return (
      <span
        style={{
          ...base,
          ...style,
          opacity: ramp(frame, at, at + 3, 0, 1),
          transform: `scale(${s})`,
          filter: t < 0.98 ? `blur(${(1 - t) * 16}px)` : undefined,
        }}
      >
        {text}
      </span>
    );
  }

  if (mode === "letters") {
    return (
      <span style={{ ...base, ...style, backgroundImage: undefined, color: undefined }}>
        {text.split("").map((ch, i) => {
          const st = at + i * 1.6;
          const t = ramp(frame, st, st + 12, 0, 1, ease.outExpo);
          let jx = 0;
          let jy = 0;
          let jr = 0;
          if (shuffleFrom !== undefined) {
            const k = ramp(frame, shuffleFrom, shuffleFrom + 4, 0, 1) * ramp(frame, shuffleFrom + 10, shuffleFrom + 22, 1, 0, ease.inOut);
            const step = Math.floor(frame / 2);
            jx = (hash(i * 13 + step) - 0.5) * 60 * k;
            jy = (hash(i * 7 + step * 3) - 0.5) * 80 * k;
            jr = (hash(i * 3 + step * 5) - 0.5) * 40 * k;
          }
          return (
            <span key={i} style={{ display: "inline-block", overflow: "hidden", verticalAlign: "top", paddingBottom: "0.08em" }}>
              <span
                style={{
                  ...base,
                  display: "inline-block",
                  transform: `translate(${jx}px, ${(1 - t) * 105 + jy}%) rotate(${jr}deg)`,
                  ...(gradient
                    ? {
                        backgroundSize: `${text.length * 100}% 100%`,
                        backgroundPosition: `${(i / Math.max(1, text.length - 1)) * 100}% 0`,
                      }
                    : {}),
                }}
              >
                {ch}
              </span>
            </span>
          );
        })}
      </span>
    );
  }

  if (mode === "wipe") {
    const t = ramp(frame, at, at + 14, 0, 1, ease.inOutExpo);
    return (
      <span style={{ ...base, ...style, clipPath: `inset(0 ${(1 - t) * 100}% -0.2em 0)` }}>{text}</span>
    );
  }

  // rise: masked line reveal with a slight skew settle
  const t = ramp(frame, at, at + 14, 0, 1, ease.outExpo);
  return (
    <span style={{ display: "inline-block", overflow: "hidden", verticalAlign: "top", paddingBottom: "0.1em", ...style }}>
      <span style={{ ...base, transform: `translateY(${(1 - t) * 110}%) skewY(${(1 - t) * 7}deg)` }}>{text}</span>
    </span>
  );
};

/** Exit wrapper: "split" tears the block into top/bottom halves moving apart, "up" lifts it out. */
export const Exit: React.FC<{ at: number; dur?: number; mode?: "split" | "up" | "blur"; children: React.ReactNode }> = ({
  at,
  dur = 12,
  mode = "split",
  children,
}) => {
  const frame = useCurrentFrame();
  const t = ramp(frame, at, at + dur, 0, 1, ease.inOutExpo);
  if (t <= 0) return <>{children}</>;
  if (t >= 1) return null;
  if (mode === "up") {
    return <div style={{ transform: `translateY(${-t * 140}px)`, opacity: 1 - t, filter: `blur(${t * 10}px)` }}>{children}</div>;
  }
  if (mode === "blur") {
    return <div style={{ transform: `scale(${1 + t * 0.25})`, opacity: 1 - t, filter: `blur(${t * 24}px)` }}>{children}</div>;
  }
  const dx = t * 260;
  return (
    <div style={{ position: "relative" }}>
      <div style={{ clipPath: "inset(0 0 50% 0)", transform: `translateX(${-dx}px)`, opacity: 1 - t * 0.9 }}>{children}</div>
      <div
        style={{
          position: "absolute",
          inset: 0,
          clipPath: "inset(50% 0 0 0)",
          transform: `translateX(${dx}px)`,
          opacity: 1 - t * 0.9,
        }}
      >
        {children}
      </div>
    </div>
  );
};

export const brandGradient = `linear-gradient(90deg, ${brand.violet}, ${brand.indigo} 35%, ${brand.cyan} 65%, ${brand.green})`;
