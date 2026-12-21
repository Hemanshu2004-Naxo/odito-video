/** Contact sheet: every scene's still in one image (rendered by the report CLI with renderStill). */
import React from "react";
import { AbsoluteFill, Img, type CalculateMetadataFunction } from "remotion";
import { MANROPE } from "./theme";

export interface SheetProps { [key: string]: unknown; title: string; images: { src: string; label: string }[]; cols: number; tw: number; th: number }
const PAD = 12, LABEL = 34, HEAD = 70;

export const calculateSheetMetadata: CalculateMetadataFunction<SheetProps> = ({ props }) => {
  const rows = Math.max(1, Math.ceil(props.images.length / props.cols));
  return { durationInFrames: 1, fps: 30, width: props.cols * (props.tw + PAD) + PAD, height: HEAD + rows * (props.th + LABEL + PAD) + PAD };
};

export const ContactSheet: React.FC<SheetProps> = ({ title, images, cols, tw, th }) => (
  <AbsoluteFill style={{ background: "#F3F5FA", fontFamily: MANROPE }}>
    <div style={{ position: "absolute", left: PAD, top: 16, fontSize: 30, fontWeight: 800, color: "#0B1B4D" }}>{title}</div>
    {images.map((im, i) => (
      <div key={i} style={{ position: "absolute", left: PAD + (i % cols) * (tw + PAD), top: HEAD + Math.floor(i / cols) * (th + LABEL + PAD) }}>
        <Img src={im.src} style={{ width: tw, height: th, display: "block", border: "1px solid #CBD2E1" }} />
        <div style={{ height: LABEL, lineHeight: `${LABEL}px`, fontSize: 18, fontWeight: 700, color: "#4A5578" }}>{im.label}</div>
      </div>
    ))}
  </AbsoluteFill>
);
