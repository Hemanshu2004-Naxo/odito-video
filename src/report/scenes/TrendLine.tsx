import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import type { MetricKey } from "../data/types";
import { captionMonth } from "../script/speak";
import { MUST_MENTION_CHANGE_PCT } from "../rules/thresholds";
import { C, MANROPE, TABULAR } from "../video/theme";
import { Card, Counter, DivergingBar, clamp, useIn } from "../video/ui";
import { cueWith, type SceneProps } from "../video/layout";
import { ok } from "./common";

const CHANGE_LABEL: Partial<Record<MetricKey, string>> = {
  "traffic.changeFromPeak": "Visits vs peak", "traffic.changeFromPrevious": "Visits vs last month",
  "keywords.changeFromPeak": "Keywords vs peak", "keywords.changeFromPrevious": "Keywords vs last month",
  "keywords.top10ChangeFromPeak": "Page-one keywords vs peak", "gsc.clicksChange": "Search clicks",
};

/** Trend: visits line drawing on (peak and now marked), then the keyword histogram by Google page (peak vs now)
 *  when the voice turns to keywords. Changes the voice mentions sit beside as diverging bars. */
export const TrendLine: React.FC<SceneProps> = ({ spec, data, L }) => {
  const f = useCurrentFrame();
  const kwAt = cueWith(spec, /keyword/i, Infinity);
  const showHist = Number.isFinite(kwAt);
  const swap = showHist ? interpolate(f, [kwAt - 6, kwAt + 10], [0, 1], clamp) : 0;
  const changes = (Object.keys(CHANGE_LABEL) as MetricKey[]).filter((k) => ok(data.metrics[k]) && (spec.labels.some((l) => l.startsWith(labelPrefix(k))) || Math.abs(Number(data.metrics[k]!.value)) >= MUST_MENTION_CHANGE_PCT));
  const sideW = L.vertical ? L.cw : 520, chartW = L.vertical ? L.cw : L.cw - sideW - 40;
  const chartH = L.vertical ? 620 : L.ch;
  return (
    <div style={{ position: "absolute", left: L.x, top: L.y, width: L.cw, height: L.ch, display: "flex", flexDirection: L.vertical ? "column" : "row", gap: 40 }}>
      <Card tone={C.info} delay={0} style={{ width: chartW, height: chartH, position: "relative", padding: "24px 28px" }}>
        <div style={{ position: "absolute", inset: 24, opacity: 1 - swap }}><VisitsChart {...{ data, w: chartW - 56, h: chartH - 48 }} /></div>
        {showHist ? <div style={{ position: "absolute", inset: 24, opacity: swap }}><PageHistogram {...{ data, w: chartW - 56, h: chartH - 48, start: kwAt }} /></div> : null}
      </Card>
      {changes.length ? (
        <Card tone={C.bad} delay={10} style={{ width: sideW, alignSelf: "flex-start" }}>
          <div style={{ fontWeight: 800, fontSize: 32, marginBottom: 22 }}>Change</div>
          {changes.map((k, i) => <DivergingBar key={k} metric={data.metrics[k]!} width={sideW - 70} delay={(k.startsWith("keywords") ? (showHist ? kwAt : 30) : 20) + i * 4} label={CHANGE_LABEL[k]!} />)}
        </Card>
      ) : null}
    </div>
  );
};

const labelPrefix = (k: MetricKey) => ({ "traffic.changeFromPeak": "Visits vs peak", "traffic.changeFromPrevious": "Visits vs last month", "keywords.changeFromPeak": "Keywords vs peak", "keywords.changeFromPrevious": "Keywords vs last month", "keywords.top10ChangeFromPeak": "Page one vs peak", "gsc.clicksChange": "Clicks change" } as Record<string, string>)[k] ?? k;

const VisitsChart: React.FC<{ data: SceneProps["data"]; w: number; h: number }> = ({ data, w, h }) => {
  const f = useCurrentFrame();
  const pts = data.history.filter((p) => p.traffic !== null);
  const head = 70, foot = 46, ph = h - head - foot;
  if (pts.length < 2 || !ok(data.metrics["traffic.organic"])) {
    return <div style={{ fontFamily: MANROPE, fontSize: 30, fontWeight: 700, color: C.inkSoft }}>Not enough history yet for a trend line.</div>;
  }
  const max = Math.max(...pts.map((p) => p.traffic as number)) * 1.1;
  const X = (i: number) => (i / (pts.length - 1)) * w, Y = (v: number) => head + ph - (v / max) * ph;
  const d = pts.map((p, i) => `${i ? "L" : "M"} ${X(i).toFixed(1)} ${Y(p.traffic as number).toFixed(1)}`).join(" ");
  const draw = interpolate(f, [8, 70], [0, 1], clamp);
  const peakI = pts.reduce((b, p, i) => ((p.traffic as number) > (pts[b].traffic as number) ? i : b), 0);
  const lastI = pts.length - 1;
  const peakM = data.metrics["traffic.peak"], now = data.metrics["traffic.organic"]!;
  const markIn = (i: number) => interpolate(draw, [i / lastI - 0.02, i / lastI + 0.04], [0, 1], clamp);
  const len = w * 3;
  return (
    <div style={{ position: "relative", width: w, height: h, fontFamily: MANROPE }}>
      <div style={{ fontWeight: 800, fontSize: 32, color: C.ink }}>Estimated visits from Google, per month</div>
      <svg width={w} height={h} style={{ position: "absolute", top: 0, left: 0, overflow: "visible" }}>
        {[0.25, 0.5, 0.75, 1].map((g) => <line key={g} x1={0} x2={w} y1={head + ph - g * ph} y2={head + ph - g * ph} stroke={C.track} strokeWidth={2} />)}
        <path d={d} fill="none" stroke={C.info} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - draw)} />
        {[peakI, lastI].filter((v, i, a) => a.indexOf(v) === i).map((i) => (
          <circle key={i} cx={X(i)} cy={Y(pts[i].traffic as number)} r={11 * markIn(i)} fill={i === lastI ? C.bad : C.info} stroke={C.white} strokeWidth={4} />
        ))}
      </svg>
      {pts.map((p, i) => (i % Math.ceil(pts.length / 7) === 0 || i === lastI) ? (
        <div key={p.month} style={{ position: "absolute", top: h - 34, left: Math.min(w - 90, Math.max(0, X(i) - 45)), width: 90, textAlign: "center", fontSize: 21, fontWeight: 600, color: C.inkMute }}>{shortMonth(p.month)}</div>
      ) : null)}
      {ok(peakM) && peakI !== lastI ? <Tag x={X(peakI)} y={Y(pts[peakI].traffic as number)} w={w} text={`Peak ${peakM.displayText}`} tone={C.info} o={markIn(peakI)} /> : null}
      {/* Below the point when the line comes down into it, so the line never crosses the tag. */}
      <Tag x={X(lastI)} y={Y(pts[lastI].traffic as number)} w={w} text={`Now ${now.displayText}`} tone={C.bad} o={markIn(lastI)} below={lastI > 0 && (pts[lastI - 1].traffic as number) > (pts[lastI].traffic as number)} />
    </div>
  );
};

const Tag: React.FC<{ x: number; y: number; w: number; text: string; tone: string; o: number; below?: boolean }> = ({ x, y, w, text, tone, o, below }) => (
  <div style={{ position: "absolute", left: Math.min(w - 230, Math.max(0, x - 115)), top: below ? y + 26 : y - 64, width: 230, textAlign: "center", opacity: o }}>
    <span style={{ background: tone, color: C.white, fontWeight: 800, fontSize: 28, padding: "8px 16px", borderRadius: 10, ...TABULAR, whiteSpace: "nowrap" }}>{text}</span>
  </div>
);

/** Keywords per Google page, peak month vs now, from the monthly position buckets. */
const PageHistogram: React.FC<{ data: SceneProps["data"]; w: number; h: number; start: number }> = ({ data, w, h, start }) => {
  const f = useCurrentFrame();
  const withK = data.history.filter((p) => p.keywords !== null);
  const peak = withK.reduce<(typeof withK)[number] | null>((b, p) => (!b || (p.keywords as number) > (b.keywords as number) ? p : b), null);
  const now = data.history[data.history.length - 1];
  const p1In = useIn(start);
  if (!peak || !now?.fromPage || !peak.fromPage || peak.top10 === null || now.top10 === null) {
    return <div style={{ fontFamily: MANROPE, fontSize: 30, fontWeight: 700, color: C.inkSoft }}>Keyword positions by page aren't stored for this project.</div>;
  }
  const perPage = (fp: number[], top10: number) => [top10, ...Array.from({ length: 9 }, (_, i) => fp[i + 2] - (fp[i + 3] ?? 0))];
  const a = perPage(peak.fromPage, peak.top10), b = perPage(now.fromPage, now.top10);
  const max = Math.max(...a, ...b) * 1.08;
  const head = 110, foot = 50, ph = h - head - foot, slot = w / 10, bw = slot * 0.36;
  const grow = interpolate(f - start, [0, 40], [0, 1], { ...clamp, easing: (t) => 1 - Math.pow(1 - t, 3) });
  return (
    <div style={{ position: "relative", width: w, height: h, fontFamily: MANROPE }}>
      <div style={{ fontWeight: 800, fontSize: 32, color: C.ink }}>Keywords on each Google page</div>
      <div style={{ display: "flex", gap: 26, marginTop: 10, fontSize: 23, fontWeight: 700, color: C.inkSoft }}>
        <span><Sw c={C.grey} /> {captionMonth(peak.month)} (peak)</span><span><Sw c={C.info} /> {captionMonth(now.month)} (now)</span>
      </div>
      {a.map((va, i) => {
        const vb = b[i], x = i * slot + slot / 2;
        const ha = (va / max) * ph * grow, hb = (vb / max) * ph * grow;
        return (
          <React.Fragment key={i}>
            <div style={{ position: "absolute", left: x - bw - 2, top: head + ph - ha, width: bw, height: ha, background: C.grey, borderRadius: "6px 6px 0 0" }} />
            <div style={{ position: "absolute", left: x + 2, top: head + ph - hb, width: bw, height: hb, background: i === 0 ? C.good : C.info, borderRadius: "6px 6px 0 0", opacity: i === 0 ? 0.6 + 0.4 * p1In : 1 }} />
            <div style={{ position: "absolute", left: x - slot / 2, width: slot, top: h - 40, textAlign: "center", fontSize: 22, fontWeight: i === 0 ? 800 : 600, color: i === 0 ? C.good : C.inkMute, ...TABULAR }}>{i === 0 ? "Page 1" : i + 1}</div>
          </React.Fragment>
        );
      })}
      <div style={{ position: "absolute", left: 0, top: head + ph, width: w, height: 2, background: C.inkMute }} />
      <div style={{ position: "absolute", right: 0, top: 4, fontSize: 26, fontWeight: 800, color: C.ink, ...TABULAR }}>
        Page one: <Counter display={grp(peak.top10)} delay={start} /> → <Counter display={grp(now.top10)} delay={start + 10} />
      </div>
    </div>
  );
};
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const shortMonth = (ym: string) => `${MONTHS[Number(ym.slice(5, 7)) - 1]} ’${ym.slice(2, 4)}`;
const grp = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const Sw: React.FC<{ c: string }> = ({ c }) => <span style={{ display: "inline-block", width: 16, height: 16, borderRadius: 4, background: c, marginRight: 6, verticalAlign: "-2px" }} />;
