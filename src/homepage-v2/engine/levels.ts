/**
 * Homepage Audit video v2: snapshot -> graded areas. Pure, deterministic.
 * Every area gets exactly one level: "nodata" | "poor" | "okay" | "good" (or null = not relevant for this site),
 * plus the plain facts the script lines need. Thresholds: HOMEPAGE_VIDEO_V2_SCRIPT.md section 3.1.
 * A missing figure is never turned into 0.
 */

export type Level = "nodata" | "poor" | "okay" | "good";

export type AreaId =
  | "indexing" | "https" | "keywords" | "gbp" | "nap" | "speed" | "ai" | "onPage"
  | "technical" | "security" | "accessibility" | "social" | "analytics";

export interface Area {
  id: AreaId;
  level: Level | null;
  /** 0-100 when the area has a score (bar chart), else null. */
  score: number | null;
  /** Area-specific facts the lines use. */
  facts: Record<string, unknown>;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Snap = any;

const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v)) ? Number(v) : null);
const band = (s: number | null, poor: number, good: number): Level | null => (s === null ? null : s < poor ? "poor" : s >= good ? "good" : "okay");
const failed = (snap: Snap, section: string, rule: string): boolean =>
  (snap?.sections?.[section]?.checks ?? []).some((c: Snap) => c?.rule_id === rule && c?.status !== "pass");

export const SECURITY_HEADERS = ["csp_missing", "hsts_missing", "x_frame_missing", "x_content_type_missing", "referrer_policy_missing", "permissions_policy_missing"];

/** Overall score: same formula as the PDF mapper (never the stored snapshot.score, which can go stale). */
export function overallScore(snap: Snap): number {
  const perf = num(snap?.performance?.score) ?? num(snap?.performance_score) ?? 0;
  return Math.round((num(snap?.on_page_score) ?? 0) * 0.4 + (num(snap?.technical_score) ?? 0) * 0.2 + (num(snap?.ai_score) ?? 0) * 0.2 + perf * 0.2);
}

export function domainOf(snap: Snap): string {
  try { return new URL(snap?.url ?? snap?.page_info?.final_url ?? "").hostname.replace(/^www\./, ""); } catch { return String(snap?.url ?? "your site"); }
}

/** "4.2 s" / "980 ms" -> seconds. */
function seconds(v: unknown): number | null {
  if (typeof v !== "string") return null;
  const m = v.replace(/,/g, "").match(/([\d.]+)\s*(ms|s)\b/i);
  if (!m) return null;
  const n = Number(m[1]);
  return m[2].toLowerCase() === "ms" ? n / 1000 : n;
}

export function gradeAreas(snap: Snap): Area[] {
  const pi = snap?.page_info ?? {};
  const areas: Area[] = [];

  // ── Google indexing ──
  const noindex = pi.has_noindex === true || failed(snap, "on_page", "noindex_tag_detected") || failed(snap, "on_page", "noindex_header_detected");
  areas.push({ id: "indexing", level: noindex ? "poor" : "good", score: null, facts: {} });

  // ── HTTPS ──
  const https = pi.is_https !== false && !failed(snap, "technical", "ssl_certificate");
  const redirects = pi.https_redirect ? pi.https_redirect.redirects_to_https !== false : !failed(snap, "technical", "https_redirect");
  areas.push({ id: "https", level: !https || !redirects ? "poor" : "good", score: null, facts: { noHttps: !https, noRedirect: https && !redirects } });

  // ── Page-1 keywords (DataForSEO, saved on the audit) ──
  const tk = snap?.top_keywords?.result;
  if (!tk) areas.push({ id: "keywords", level: "nodata", score: null, facts: {} });
  else {
    const m = tk.metrics ?? {};
    const items: Snap[] = Array.isArray(tk.items) ? tk.items : [];
    const count = num(m.count) ?? num(tk.totalCount) ?? items.length;
    const top3 = (num(m.pos_1) ?? 0) + (num(m.pos_2_3) ?? 0);
    const rows = items.filter((k) => typeof k?.keyword === "string").slice(0, 5).map((k) => ({ keyword: k.keyword as string, position: num(k.position), visits: num(k.etv), volume: num(k.search_volume) }));
    const best = [...rows].sort((a, b) => (a.position ?? 99) - (b.position ?? 99))[0] ?? null;
    areas.push({
      id: "keywords",
      level: count === 0 ? "poor" : count >= 10 || top3 >= 3 ? "good" : "okay",
      score: null,
      facts: { count, top3, visits: num(m.etv), rows, best, location: snap.top_keywords.market?.location_name ?? null },
    });
  }

  // ── Google Business profile ──
  const g = pi.google_business_presence;
  if (!g) areas.push({ id: "gbp", level: "nodata", score: null, facts: { skipped: true } });
  else {
    const rating = num(g.rating), reviews = num(g.review_count) ?? 0;
    let level: Level = "good", kind = "good";
    if (g.found !== true) { level = "poor"; kind = "notFound"; }
    else if (rating !== null && rating < 4) { level = "poor"; kind = "lowRating"; }
    else if (reviews < 5) { level = "okay"; kind = "fewReviews"; }
    else if (reviews < 20 || rating === null || rating < 4.2) { level = "okay"; kind = "okay"; }
    areas.push({ id: "gbp", level, score: null, facts: { kind, rating, reviews, name: g.business_name ?? null, category: g.category ?? null } });
  }

  // ── Address / phone on the site (only relevant when a local business was looked up) ──
  const ap = pi.local_seo?.address_phone;
  if (!g || !ap) areas.push({ id: "nap", level: null, score: null, facts: {} });
  else {
    const phone = Boolean(ap.phone), address = Boolean(ap.address);
    areas.push({ id: "nap", level: phone && address ? "good" : phone || address ? "okay" : "poor", score: null, facts: { phone, address } });
  }

  // ── Speed (PageSpeed, mobile) ──
  const mob = snap?.performance?.mobile;
  let mScore = num(mob?.score);
  if (mScore !== null && mScore <= 1) mScore = Math.round(mScore * 100);
  if (mScore === null || mScore === 0 || snap?.performance?.status === "failed") areas.push({ id: "speed", level: "nodata", score: null, facts: {} });
  else areas.push({ id: "speed", level: band(mScore, 50, 90), score: mScore, facts: { mobile: mScore, lcp: seconds(mob?.lcp) } });

  // ── AI visibility ──
  const ai = num(snap?.ai_score);
  const llmsMissing = pi.llms_txt ? pi.llms_txt.exists === false : failed(snap, "ai", "llms_txt_missing");
  const id = pi.identity_schema;
  const noIdentity = id ? !id.present || (Array.isArray(id.types) && id.types.length === 0) : failed(snap, "ai", "identity_schema_missing");
  const aiWords = num(pi.llm_readability?.word_count) ?? num(pi.word_count);
  const tooShort = aiWords !== null && aiWords < 300;
  areas.push({ id: "ai", level: band(ai, 50, 80), score: ai, facts: { llmsMissing, noIdentity, tooShort, readability: num(pi.llm_readability?.score) } });

  // ── On-page ──
  const onp = num(snap?.on_page_score);
  const title = typeof pi.title === "string" ? pi.title.trim() : "";
  const titleLen = num(pi.title_length) ?? (title ? title.length : 0);
  const imgs = pi.image_alt_percentage ?? {};
  const images = num(imgs.total) ?? 0, withAlt = num(imgs.with_alt) ?? images;
  const meta = typeof pi.meta_description === "string" && pi.meta_description.trim() !== "";
  const h1 = num(pi.h1_count);
  const words = num(pi.word_count);
  const onFacts = {
    noTitle: !title, titleLen, titleLong: titleLen > 60, titleShort: Boolean(title) && titleLen < 30,
    noMeta: !meta, noH1: h1 === 0, manyH1: h1 !== null && h1 > 1, images, noAlt: Math.max(0, images - withAlt),
    thin: words !== null && words < 300, words,
  };
  const hardMiss = onFacts.noTitle || onFacts.noMeta || onFacts.noH1;
  areas.push({ id: "onPage", level: hardMiss ? "poor" : band(onp, 50, 85), score: onp, facts: onFacts });

  // ── Technical ──
  const tech = num(snap?.technical_score);
  areas.push({
    id: "technical", level: band(tech, 50, 85), score: tech,
    facts: { noSitemap: pi.sitemap_xml ? pi.sitemap_xml.exists === false : failed(snap, "technical", "xml_sitemap"), noRobots: failed(snap, "technical", "robots_txt"), noCanonical: failed(snap, "technical", "canonical_missing") },
  });

  // ── Security headers (always one grouped line) ──
  const secChecks: Snap[] = snap?.sections?.security?.checks ?? [];
  const missing = secChecks.filter((c) => SECURITY_HEADERS.includes(c?.rule_id) && c?.status !== "pass").length;
  areas.push({ id: "security", level: secChecks.length === 0 ? null : missing === 0 ? "good" : missing <= 3 ? "okay" : "poor", score: num(snap?.security_score), facts: { missing } });

  // ── Accessibility ──
  const a11yDone = snap?.accessibility_metrics?.status === "completed" || snap?.sections?.accessibility?.status === "completed";
  const a11y = a11yDone ? num(snap?.sections?.accessibility?.score) ?? num(snap?.accessibility_metrics?.score) : null;
  const a11yFailed: string[] = (snap?.sections?.accessibility?.checks ?? []).filter((c: Snap) => c?.status !== "pass").map((c: Snap) => c.rule_id);
  areas.push({ id: "accessibility", level: a11y === null ? "nodata" : band(a11y, 70, 90), score: a11y, facts: { failed: a11yFailed } });

  // ── Social links ──
  const ss = pi.social_signals ?? {};
  const linked = ["facebook", "instagram", "linkedin", "twitter", "youtube"].filter((k) => ss?.[k]?.found === true);
  areas.push({ id: "social", level: linked.length === 0 ? "poor" : linked.length >= 3 ? "good" : "okay", score: null, facts: { linked } });

  // ── Analytics ──
  const an = pi.analytics;
  areas.push({ id: "analytics", level: an ? (an.detected ? "good" : "poor") : failed(snap, "on_page", "analytics_missing") ? "poor" : "good", score: null, facts: {} });

  return areas;
}
