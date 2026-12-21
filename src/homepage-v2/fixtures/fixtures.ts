/**
 * Test snapshots for the homepage video v2: the REAL naxonify.in audit (fixtures/naxonify.real.json) and five synthetic variants built
 * from its shape (".test" domains, so they can never be mistaken for a real site). One per data type in HOMEPAGE_VIDEO_V2_SCRIPT.md §4.
 */
import real from "./naxonify.real.json";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Snap = any;
export interface Fixture { id: string; auditId: string; snapshot: Snap; test: boolean }

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

function setChecks(s: Snap, section: string, failing: string[]) {
  for (const c of s.sections[section]?.checks ?? []) c.status = failing.includes(c.rule_id) ? "fail" : "pass";
}

function keywords(count: number, top3: number, etv: number, rows: [string, number, number][], location = "India") {
  return {
    target: "x", market: { location_name: location, language_name: "English" }, fetchedAt: "2026-12-18T00:00:00Z",
    result: {
      totalCount: count, metrics: { count, etv, pos_1: Math.min(top3, 2), pos_2_3: Math.max(0, top3 - 2), pos_4_10: count - top3 },
      items: rows.map(([keyword, position, e]) => ({ keyword, position, position_absolute: position, etv: e, search_volume: e * 6, relative_url: "/" })),
    },
  };
}

function base(url: string): Snap {
  const s = clone(real.snapshot) as Snap;
  s.url = url;
  s.page_info.final_url = url;
  return s;
}

/** B — weak local business: no HTTPS, no Google profile, nothing on page one, slow. */
function weak(): Snap {
  const s = base("http://sharma-sweets.test");
  Object.assign(s, { on_page_score: 35, technical_score: 40, ai_score: 30, performance_score: 30, security_score: 0, total_pages: 12, hidden_issues: "54" });
  s.performance = { status: "completed", score: 28, mobile: { score: 28, lcp: "7.8 s", fcp: "3.9 s", cls: "0.21", tbt: "1,240 ms" }, desktop: { score: 52 } };
  Object.assign(s.page_info, {
    is_https: false, https_redirect: { redirects_to_https: false }, title: "", title_length: 0, meta_description: "", h1_count: 0, word_count: 140,
    image_alt_percentage: { total: 12, with_alt: 2, percentage: 17 }, analytics: { detected: false }, llms_txt: { exists: false },
    identity_schema: { present: false, types: [] }, llm_readability: { score: 35, word_count: 140 },
    social_signals: { facebook: { found: false }, instagram: { found: false }, linkedin: { found: false }, twitter: { found: false }, youtube: { found: false } },
    google_business_presence: { found: false }, local_seo: { address_phone: { found: false, phone: null, address: null } },
  });
  s.sections.accessibility.score = 62;
  setChecks(s, "accessibility", ["missing_form_labels", "clickable_divs"]);
  s.top_keywords = keywords(0, 0, 0, []);
  return s;
}

/** C — strong site: page-one keywords, strong Google profile, fast. */
function strong(): Snap {
  const s = base("https://bright-dental.test");
  Object.assign(s, { on_page_score: 92, technical_score: 100, ai_score: 85, performance_score: 94, security_score: 83, total_pages: 64, hidden_issues: "21" });
  s.performance = { status: "completed", score: 94, mobile: { score: 94, lcp: "1.6 s" }, desktop: { score: 99 } };
  Object.assign(s.page_info, {
    title: "Bright Dental Clinic in Pune | Painless Implants & Braces", title_length: 57, image_alt_percentage: { total: 9, with_alt: 9, percentage: 100 },
    llms_txt: { exists: true }, identity_schema: { present: true, types: ["Dentist"] },
    social_signals: { facebook: { found: true }, instagram: { found: true }, linkedin: { found: false }, twitter: { found: false }, youtube: { found: true } },
    google_business_presence: { found: true, business_name: "Bright Dental Clinic", category: "Dentist", rating: 4.8, review_count: 132 },
    local_seo: { address_phone: { found: true, phone: "+91 20 0000 0000", address: "Baner, Pune" } },
  });
  setChecks(s, "security", ["permissions_policy_missing"]);
  setChecks(s, "on_page", []);
  s.top_keywords = keywords(42, 5, 1400, [["dentist in baner", 1, 410], ["painless root canal pune", 2, 260], ["dental implants pune", 4, 190], ["braces cost pune", 6, 120], ["best dentist near me", 8, 95]]);
  return s;
}

/** D — hidden from Google (noindex), otherwise like the real audit. */
function hidden(): Snap {
  const s = base("https://quiet-studio.test");
  s.page_info.has_noindex = true;
  setChecks(s, "on_page", ["noindex_tag_detected", "image_alt_text"]);
  return s;
}

/** E — middling: everything okay, nothing extreme. */
function middling(): Snap {
  const s = base("https://greenleaf-interiors.test");
  Object.assign(s, { on_page_score: 70, technical_score: 80, ai_score: 62, performance_score: 61, security_score: 50, total_pages: 18, hidden_issues: "27" });
  s.performance = { status: "completed", score: 61, mobile: { score: 61, lcp: "3.1 s" }, desktop: { score: 84 } };
  Object.assign(s.page_info, {
    social_signals: { facebook: { found: true }, instagram: { found: true }, linkedin: { found: false }, twitter: { found: false }, youtube: { found: false } },
    google_business_presence: { found: true, business_name: "Greenleaf Interiors", category: "Interior designer", rating: 4.1, review_count: 12 },
    local_seo: { address_phone: { found: true, phone: "+91 00000 00000", address: null } },
  });
  s.sections.accessibility.score = 82;
  setChecks(s, "accessibility", ["focus_issues"]);
  setChecks(s, "security", ["csp_missing", "permissions_policy_missing", "referrer_policy_missing"]);
  s.top_keywords = keywords(4, 0, 38, [["interior designer wakad", 5, 18], ["modular kitchen wakad", 7, 11], ["greenleaf interiors", 4, 6], ["home interiors pimpri", 9, 3]]);
  return s;
}

/** F — partial: speed failed, accessibility not finished, no keywords, business step skipped. */
function partial(): Snap {
  const s = base("https://pending-check.test");
  delete s.page_info.google_business_presence;
  s.accessibility_metrics = { status: "processing" };
  s.sections.accessibility = { status: "processing", checks: [] };
  return s;
}

export const FIXTURES: Fixture[] = [
  { id: "A-naxonify-real", auditId: real.auditId, snapshot: clone(real.snapshot), test: false },
  { id: "B-weak", auditId: "fixture-weak", snapshot: weak(), test: true },
  { id: "C-strong", auditId: "fixture-strong", snapshot: strong(), test: true },
  { id: "D-hidden", auditId: "fixture-hidden", snapshot: hidden(), test: true },
  { id: "E-middling", auditId: "fixture-middling", snapshot: middling(), test: true },
  { id: "F-partial", auditId: "fixture-partial", snapshot: partial(), test: true },
];
