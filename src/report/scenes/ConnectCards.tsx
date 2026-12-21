import React from "react";
import { Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C, MANROPE } from "../video/theme";
import { Card, clamp, fitSize, useIn } from "../video/ui";
import { cueWith, type SceneProps, type Layout } from "../video/layout";
import { StateIcon } from "./common";

/** Accounts still to connect (grey plug cards) + the call to action. */
export const ConnectCards: React.FC<SceneProps> = ({ spec, L }) => {
  const f = useCurrentFrame();
  const cards = spec.labels;
  const ctaAt = cueWith(spec, /odito/i, 60);
  const ctaIn = interpolate(f, [ctaAt, ctaAt + 16], [0, 1], clamp);
  const cols = L.vertical ? 1 : Math.min(2, Math.max(1, cards.length)), gap = 26;
  const w = (L.cw - gap * (cols - 1)) / cols;
  return (
    <div style={{ position: "absolute", left: L.x, top: L.y, width: L.cw, fontFamily: MANROPE }}>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, ${w}px)`, gap }}>
        {cards.map((l, i) => {
          const [name, state] = l.split(" · ");
          return (
            <Card key={l} tone={C.grey} grey delay={10 + i * 8} style={{ width: w, display: "flex", alignItems: "center", gap: 18 }}>
              <StateIcon state={/waiting/.test(state ?? "") ? "updating" : "connect"} />
              <div style={{ fontSize: fitSize(name, w - 300, 36, 20, 0.58), fontWeight: 800, color: C.ink, whiteSpace: "nowrap" }}>{name}</div>
              <div style={{ marginLeft: "auto", fontSize: 26, fontWeight: 700, color: C.inkSoft, whiteSpace: "nowrap" }}>{state === "connect" ? "Connect" : state}</div>
            </Card>
          );
        })}
      </div>
      <div style={{ marginTop: 44, opacity: ctaIn, transform: `translateY(${(1 - ctaIn) * 20}px)`, color: C.white, fontSize: L.vertical ? 40 : 46, fontWeight: 800 }}>
        Open odito to see every fix, step by step.
      </div>
    </div>
  );
};

/** Final card: odito logo, project domain. No voice. */
export const EndCard: React.FC<{ L: Layout; domain: string }> = ({ L, domain }) => {
  const p = useIn(4, 16);
  return (
    <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 34, fontFamily: MANROPE, opacity: p }}>
      <Img src={staticFile("brand/odito-logo-on-dark.png")} style={{ width: L.vertical ? 520 : 560, transform: `scale(${0.92 + 0.08 * p})` }} />
      <div style={{ color: "rgba(255,255,255,0.75)", fontSize: fitSize(`Report for ${domain}`, L.w - 200, 34, 20, 0.58), fontWeight: 600 }}>Report for {domain}</div>
    </div>
  );
};
