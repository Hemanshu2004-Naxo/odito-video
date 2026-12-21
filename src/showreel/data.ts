// Every number in the showreel comes from a real Odito screen captured on 2026-11-03
// for the Naxonify-Com project (naxonify.com, 71 crawled pages). Each value names the
// screenshot it was read from so it can be re-verified against public/odito-screens/.
// Boxes are CSS pixels in the 1920x1080 viewport (screens are captured at 2x).

export type Box = { x: number; y: number; w: number; h: number };

export const SCREENS = {
  dashboard: "odito-screens/dashboard.png",
  technical: "odito-screens/technicalchecks.png",
  onpage: "odito-screens/onpage.png",
  accessibility: "odito-screens/accessibility.png",
  pagespeed: "odito-screens/pagespeed.png",
  backlinks: "odito-screens/backlinks.png",
  referring: "odito-screens/referring.png",
  aiso: "odito-screens/aiso.png",
  aeo: "odito-screens/aeo.png",
  geo: "odito-screens/geo.png",
  google: "odito-screens/google.png",
} as const;

export const REAL = {
  // dashboard.png — Overview Dashboard
  dashboard: {
    seoHealth: 62,
    aiVisibility: 45,
    performance: 56,
    technicalHealth: 60,
    pagesCrawled: 71,
    totalIssues: 1028,
    critical: 598,
  },
  // technicalchecks.png
  technical: { totalChecks: 10, critical: 1, warnings: 3, passed: 6, health: 60, insightGain: 6 },
  // onpage.png — "23 issue types · 669 SEO issues · 71 pages analyzed"
  onpage: { issues: 669, types: 23, pages: 71 },
  // accessibility.png — "10 issue types · 359 total issues"
  accessibility: { issues: 359, types: 10 },
  // pagespeed.png — mobile
  pagespeed: { performance: 50, lcp: "4.7 s", cls: "0.092", tbt: "770 ms", seo: 100 },
  // backlinks.png — Backlink Overview
  backlinks: { domainRank: 19, backlinks: 38, referringDomains: 31, dofollowDomainsPct: 93.5 },
  // aiso.png / aeo.png / geo.png
  aiso: { score: 79, crawlability: 83, citability: 100, authority: 53, coverage: 80 },
  aeo: { score: 28 },
  geo: { score: 26 },
  // aiso.png — AI Crawlability Center cards marked PASS
  botsPassing: ["GPTBot", "ClaudeBot", "PerplexityBot", "Google-Extended", "Bingbot"],
} as const;

export const BOX = {
  dashboard: {
    gauges: { x: 300, y: 174, w: 1580, h: 169 },
    seoHealth: { x: 300, y: 174, w: 383, h: 169 },
    explainer: { x: 300, y: 367, w: 1580, h: 132 },
    summary: { x: 300, y: 566, w: 780, h: 85 },
  },
  technical: {
    kpis: { x: 300, y: 153, w: 1240, h: 113 },
    health: { x: 300, y: 288, w: 316, h: 122 },
    priority: { x: 632, y: 288, w: 908, h: 122 },
    insight: { x: 1560, y: 442, w: 320, h: 157 },
    breakdown: { x: 1560, y: 153, w: 320, h: 273 },
    checks: { x: 300, y: 490, w: 1240, h: 455 },
    securityRow: { x: 926, y: 491, w: 614, h: 89 },
    securityFix: { x: 1466, y: 520, w: 60, h: 31 },
  },
  onpage: {
    header: { x: 300, y: 80, w: 600, h: 60 },
    firstRows: { x: 300, y: 205, w: 1580, h: 150 },
    fixColumn: { x: 1588, y: 240, w: 118, h: 610 },
  },
  accessibility: {
    header: { x: 300, y: 80, w: 600, h: 60 },
    rows: { x: 300, y: 205, w: 1580, h: 190 },
  },
  pagespeed: {
    score: { x: 300, y: 145, w: 780, h: 227 },
    core: { x: 1100, y: 145, w: 780, h: 408 },
    lcp: { x: 1104, y: 205, w: 772, h: 50 },
  },
  backlinks: {
    kpis: { x: 300, y: 210, w: 1580, h: 122 },
    rank: { x: 300, y: 210, w: 519, h: 122 },
    counts: { x: 298, y: 355, w: 1584, h: 135 },
    follow: { x: 300, y: 514, w: 782, h: 332 },
  },
  aiso: {
    score: { x: 300, y: 127, w: 915, h: 246 },
    ring: { cx: 420, cy: 252, r: 94 },
    cards: { x: 1231, y: 127, w: 649, h: 246 },
    bots: { x: 300, y: 446, w: 1580, h: 304 },
    gptbot: { x: 300, y: 446, w: 516, h: 144 },
  },
  aeo: { score: { x: 300, y: 127, w: 915, h: 284 }, readiness: { x: 300, y: 443, w: 1580, h: 200 } },
  geo: { score: { x: 300, y: 141, w: 915, h: 345 }, schema: { x: 300, y: 520, w: 1580, h: 400 } },
  google: {
    services: { x: 300, y: 360, w: 1580, h: 560 },
    searchConsole: { x: 322, y: 384, w: 1531, h: 154 },
    analytics: { x: 322, y: 563, w: 1531, h: 155 },
    businessProfile: { x: 322, y: 743, w: 1531, h: 154 },
  },
} as const;

export const SITE_URL = "oditoai.com"; // canonical domain used across frontend/app
