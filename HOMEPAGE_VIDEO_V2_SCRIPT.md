# Homepage Audit Video v2 — findings, script engine, storyboard

Status: **draft for owner approval** (2026-12-18, rev 2: every area now has NO DATA / POOR / OKAY / GOOD lines; missing data is said,
not skipped). Nothing has been built or deleted yet.

---

## 1. What exists today (and why it feels bad)

Pipeline: Quick Audit page "Video report" button → backend `POST /external/homepage-audit-video` → Job `HOMEPAGE_VIDEO_GENERATION` →
video worker `processors/homepageAuditProcessor.js` → `adapters/homepageAuditAdapter.js` → `narrations/homepageAuditNarration.js` →
11 fixed scenes in `src/homepage-audit/` (composition `HomepageAuditVideo`) → per-slide ElevenLabs voice → mp4.

| Problem | Evidence |
|---|---|
| Same 11 scenes, same order, for every site, 2–3 min long | `_buildSlides` always emits 11 slides |
| It reads numbers, not meaning: "Your Security score is 0 percent" | every `_sN_*` narration line |
| Some lines are **false** for many sites | Performance narration is a fixed "requires improvement" sentence even for fast sites; GBP line says "Your Google Business Profile is verified" whenever a profile is *found* |
| Missing data becomes `0` | adapter uses `|| 0` everywhere (performance 0, accessibility 0 when the check never ran) |
| Intro and outro are static boilerplate | `_s1_intro`, `_s11_finalSummary` |
| No real animation language — slides fade | `SceneFadeWrapper` |
| The video can start before performance / accessibility / keywords have finished | the button works as soon as the audit exists |

## 2. What the data really looks like (checked)

Dev database: **3 audits, 1 domain** (naxonify.in), so the variety had to come from the audit engine itself: it can emit **~100 rule ids** across
on-page, technical, AI, performance, security and accessibility, plus page facts (title length, word count, image alt counts, schema types,
analytics, llms.txt, sitemap, HTTPS redirect, local NAP, social links, Google Business profile, LLM readability, response time) and now the
**Google page-1 keywords** (`snapshot.top_keywords`).

Real audit (naxonify.in, newest) shows why the script must *interpret* data, not read it:

| Field | Raw value | What it really means |
|---|---|---|
| performance | status `completed`, score `null`, every metric `N/A` | PageSpeed **failed** silently — say nothing about speed (old video would say "0" or the static "needs improvement") |
| Title Tag check | fail: "missing or improperly formatted" | title exists, 62 chars → "a little long", not missing |
| Image Alt check | fail: "Many images lack alt text" | 3 of 4 images have it → "1 image has no description" |
| Hreflang | fail, severity **high** | only matters for multi-language sites → never in the video |
| FAQ Optimization | fail, high | the page **has** FAQPage schema; check wants ≥2 schema types → say "only FAQ schema, nothing about who you are" |
| Security score | **0** | 6 missing browser-safety headers → "6 safety settings missing, one server change" (never "0%", never "unsafe/hacked") |
| Google Business | found, 5.0 ★, **1 review** | not a win — "perfect score from just one review" |
| Accessibility | 100, all 9 checks pass | a real win |
| hidden_issues / total_pages | 39 / 29 | honest teaser for the full audit CTA |

## 3. The new approach: a story engine, not a slideshow

```
snapshot ──► FACTS (typed, graded, with "how sure" + "how much it matters to a business owner")
         ──► STORY (hook → score → wins → top problems → keywords? → local? → quick fixes → CTA)
         ──► SCRIPT (short sentences, variant phrasings seeded by audit id)
         ──► SCENES (only the ones the story needs) + voice + SFX + music ──► 45–75 s video
```

### 3.1 Every area has 4 levels: NO DATA · POOR · OKAY · GOOD

Every area is graded into exactly one level, and **every level has its own script lines** (3.3). Missing data is never a 0 and never
silent: it is said, briefly (3.2).

| Area | NO DATA when | POOR | OKAY | GOOD |
|---|---|---|---|---|
| Overall score | — (always computed) | < 50 | 50–69 | 70–84 = good, ≥ 85 = excellent |
| Google indexing | crawl failed | `noindex` tag/header → **critical, always the hook** | — | indexable (only said if nothing else to praise) |
| HTTPS | — | no HTTPS, or no http→https redirect | — | HTTPS + redirect |
| Page-1 keywords | `top_keywords` absent / failed | 0 page-1 keywords | 1–9 page-1, none in top 3 | ≥ 10 page-1, or ≥ 3 in top 3 |
| Google Business | lookup not run (user skipped business step) | not found, or rating < 4.0 | found, < 5 reviews ("only N"), or 5–19 reviews | rating ≥ 4.2 and ≥ 20 reviews |
| Address / phone on site | — | both missing | one missing | both shown |
| Speed (PageSpeed mobile) | score null / metrics "N/A" | < 50 | 50–89 | ≥ 90 |
| AI visibility (ai score + facts) | — | < 50 | 50–79 | ≥ 80 |
| On-page (title, description, H1, images, words) | — | on-page < 50, or title/description/H1 missing | 50–84 | ≥ 85 |
| Technical (sitemap, robots, canonical) | — | < 50 | 50–84 | ≥ 85 |
| Security headers | — | 4–6 missing | 1–3 missing | none missing |
| Accessibility | check never finished | < 70 | 70–89 | ≥ 90 |
| Social links | — | 0 linked | 1–2 linked | ≥ 3 linked |
| Analytics | — | none detected | — | detected |
| Hreflang | — | — | — | never mentioned (single-language sites are normal) |

Never say: "0 percent", "verified" (we only know *found*), "hacked/unsafe", a number we didn't measure, or praise a rating built on < 5 reviews.

### 3.2 How NO DATA is said

- Said **once**, grouped, in its own short beat right before the CTA:
  - 1 area: "We couldn't measure your page speed this time — run the audit again in a few minutes to see it."
  - 2–3 areas: "A few checks didn't finish this time — page speed and Google rankings. Run the audit again to fill them in."
  - 4+ areas: the hook warns up front: "Some of our checks couldn't finish for this site, so this is a partial look."
- On screen: grey dashed card with an hourglass icon and **"Not measured yet"** — never an empty dial or a 0.
- A NO DATA area never counts as a win or a problem, and never changes the overall score.
- Exception: Google Business when the user skipped the business step is not "missing data". Instead: "We didn't check a Google Business
  profile — add your business name in the audit to include it."

### 3.3 Line library (every area × every level)

Placeholders in `{braces}` come from the data. Each line has 2 variants. The audit id picks the variant, so a re-render of the same audit
gives the same video.

**Overall score** (always, in the Score scene)
- EXCELLENT: "{domain} scored {score} out of 100 — that's excellent." / "A score of {score}. Your homepage is in great shape."
- GOOD: "{domain} scored {score}. A good result, with a few things holding it back." / "{score} out of 100 — good, and close to great."
- OKAY: "{domain} scored {score}. Solid foundations, but some important gaps." / "{score} out of 100. The basics are there; the details are costing you."
- POOR: "{domain} scored {score}. There's a lot of room to grow — and most fixes are simple." / "{score} out of 100. Let's look at what's holding it back."

**Google indexing**
- POOR (hook): "Stop — your homepage is telling Google not to show it in search results." Fix: "Remove the 'noindex' setting from your homepage."
- GOOD: (only as a filler win) "Google is allowed to show your homepage."

**HTTPS**
- POOR: "Your site isn't secure — browsers warn visitors before they even see it." Fix: "Turn on an SSL certificate; most hosts do it free."
  / no redirect: "People who type your address without https land on an insecure version." Fix: "Redirect http to https."
- GOOD: (filler win) "Your site is secure, with HTTPS set up properly."

**Page-1 keywords**
- NO DATA: grouped beat (3.2) — "Google rankings".
- POOR: "Right now, your site isn't on Google's first page for any search." / "Google doesn't show you on page one for anything yet."
- OKAY: "You're on Google's first page for {count} {searches}, best for '{bestKeyword}' at number {bestPos}." /
  "{count} searches already find you on page one — none in the top three yet."
- GOOD: "You're on Google's first page for {count} searches — {top3} of them in the top three — bringing about {visits} visits a month." /
  "Already on page one for {count} searches, led by '{bestKeyword}'."

**Google Business profile**
- NO DATA (business step skipped): see 3.2 exception.
- POOR not found: "We couldn't find a Google Business profile for you — that's how most people find local businesses on Maps." Fix: "Claim your free profile."
- POOR low rating: "Your Google rating is {rating} from {reviews} reviews — below what most customers trust." Fix: "Reply to reviews and ask happy customers for new ones."
- OKAY few reviews: "Your Google profile has {rating} stars — from just {reviews} {review}. A few more would make it far more convincing." /
  "{rating} stars on Google from {reviews} reviews — good, but more reviews would help."
- GOOD: "{rating} stars on Google from {reviews} reviews — customers clearly trust you." / "A strong {rating}-star Google profile with {reviews} reviews."

**Address / phone on site**
- POOR: "Your homepage doesn't show your address or phone number, so Google can't connect your website to your business."
- OKAY: "Your homepage shows your {present} but not your {missing}."
- GOOD: (filler win) "Your address and phone are right there on the homepage."

**Speed (PageSpeed, mobile)**
- NO DATA: grouped beat (3.2) — "page speed".
- POOR: "On a phone, your main content takes {lcp} to appear — most visitors leave before that." / "Your homepage is slow on phones: speed score {mobile} out of 100."
- OKAY: "Speed is okay — {mobile} on phones — with room to be faster." (usually not given airtime unless few problems)
- GOOD: "Fast on phones too — a speed score of {mobile}." / "Your homepage loads quickly, even on mobile."

**AI visibility** (speaks the specific facts, not the score)
- POOR: "AI tools like ChatGPT can barely see you: {aiFacts}." where `{aiFacts}` = up to 2 of: "there's no llms.txt guide to your site" ·
  "nothing on the page tells them who you are or what you sell" · "there's too little text for them to understand your business".
  Fix: "Add an llms.txt file and business details in your page's code."
- OKAY: "AI search can read your page, but it's missing {aiFact}."
- GOOD: "AI tools like ChatGPT can clearly understand your homepage." / "Your homepage is easy for AI search to read and quote."

**On-page** (speaks the worst real fact)
- POOR: one of — "Your homepage has no title in Google results." · "There's no description under your link in Google." ·
  "Your page has no main heading." · "{noAlt} of {images} images have no description." · "There's very little text — {words} words."
- OKAY: "A few small fixes: your title is {titleLen} characters — a little {long|short} — and {noAlt} image{s} {has|have} no description."
- GOOD: "Your title, description and headings are all set up well."

**Technical**
- POOR: "Google has no map of your site — your sitemap is missing." / "Your robots file is missing, so search engines get no guidance."
- OKAY: (rarely aired) "A couple of technical settings need a tidy-up."
- GOOD: "Your technical setup is spotless." / "Technically, everything checks out."

**Security headers** (always one grouped line, never alarming)
- POOR: "{missing} safety settings are missing on your server — one change fixes all of them."
- OKAY: "{missing} small safety {setting} {is|are} missing — a quick server change."
- GOOD: "All the important browser safety settings are in place."

**Accessibility**
- NO DATA: grouped beat (3.2) — "accessibility".
- POOR: "Some visitors can't use your site: {a11yFact}." (e.g. "forms without labels", "buttons screen readers can't name")
- OKAY: "Accessibility is mostly good, with {issues} {issue} to fix."
- GOOD: "Every accessibility check passed — your site works for everyone." / "Fully accessible: all checks passed."

**Social links**
- POOR: "Your homepage doesn't link to any social profiles." (soft; quick fix)
- OKAY: not aired.
- GOOD: (filler win) "Your social profiles are linked from your homepage."

**Analytics**
- POOR: "There's no analytics on your site, so you can't see who visits." Fix: "Add Google Analytics — it's free."
- GOOD: not aired (expected).

### 3.4 Which lines make it into the video

- **GOOD** lines compete for the 1–2 **Wins** slots (most impressive first: keywords › Google rating › speed › accessibility › technical).
  Filler wins (indexing, HTTPS, NAP, social) are used only when nothing better exists.
- **POOR** lines compete for the 3 **Problem** slots (business impact first: indexing › HTTPS › keywords › Google profile › local NAP › speed › AI › on-page › analytics › security › accessibility).
- **OKAY** lines are used only if fewer than 2 wins or 3 problems were found, so a middling site still gets a full story.
- Everything not aired that is quick to fix goes into the **Quick fixes** count.
- **NO DATA** areas go to the grouped beat (3.2).

### 3.5 Story assembly

1. **Hook** (pick the single strongest): noindex › no HTTPS › 4+ areas NO DATA (partial-look warning) › page-1 keywords (strong win,
   e.g. "already on page one for 74 searches") › no Google Business profile › lowest major area vs. strongest ("solid foundations, but AI
   search can barely see you").
2. **Score**: recomputed overall (same formula as the PDF mapper, never the stale stored `score`) + grade word, not a lecture.
3. **Wins**: 1–2, max 8 s. Skipped if none are real.
4. **Top problems**: max 3, ranked by business impact (visibility › trust/local › AI › polish), one plain fix each.
5. **Keywords scene**: when keywords are OKAY or GOOD (POOR is a problem card; NO DATA goes to step 8).
6. **Local scene**: when a Google profile was found (not found is a problem card; skipped lookup goes to step 8).
7. **Quick fixes**: count of problems fixable in under an hour (headers, title, alt text, NAP, llms.txt).
8. **Not measured**: the grouped NO DATA beat (3.2), only if any area is NO DATA.
9. **CTA**: "This was your homepage. Odito found N more issues on your other M pages." (only when `hidden_issues`/`total_pages` exist).

Length: target 45–75 s. Weak sites get more problem time, strong sites a shorter, celebratory cut (~40 s). Wording variants are seeded by
the audit id, so 100 videos don't all sound identical, but the same audit always produces the same video.

## 4. Sample scripts (what the engine would produce)

### A. naxonify.in — REAL data (≈55 s)
1. **Hook** — "naxonify.in scored 68. Strong foundations — but AI search can barely see you."
2. **Wins** — "Good news first: your technical setup is a perfect 100, and every accessibility check passed."
3. **Problem 1 (AI)** — "Tools like ChatGPT have no guide to your site. There's no llms.txt file, and your page only tells them about FAQs — not who you are or what you sell."
4. **Problem 2 (Google Business)** — "Your Google profile has a perfect five stars — from just one review. A few more would make it far more convincing."
5. **Problem 3 (local)** — "Your homepage doesn't show your address or phone number, so Google can't connect your website to your business."
6. **Quick fixes** — "Three quick fixes: six missing safety settings on your server, your address and phone on the page, and a description for the one image that has none."
7. **Not measured** — "A couple of checks didn't finish this time — page speed and Google rankings. Run the audit again to fill them in."
8. **CTA** — "This was just your homepage. Odito found 39 more issues across your other 28 pages. Get the full audit at odito dot ai."

Levels behind it: overall 68 = OKAY · technical 100 = GOOD · accessibility 100 = GOOD · AI 45 = POOR · Google profile 5.0 from 1 review = OKAY
(few reviews) · address/phone = POOR · security 6 missing = POOR (grouped into quick fixes) · images 1 of 4 = OKAY · speed = NO DATA
(PageSpeed returned no numbers) · keywords = NO DATA (audit made before the keywords feature).

### B. Weak local business — fixture (≈70 s)
Hook "Your site isn't secure — browsers warn visitors before they even see it." → score 34 ("needs work") → no wins line →
problems: no HTTPS · no Google Business profile · not on Google's first page for any search → quick fixes: title + description + phone →
CTA.

### C. Strong site — fixture (≈40 s)
Hook "Already on Google's first page for 42 searches — 5 of them in the top three." → score 88 → wins: speed 94 on phones, everything
described for screen readers → one polish item (llms.txt) → CTA.

### D. Hidden from Google — fixture
Hook overrides everything: "Stop — your homepage is telling Google not to show it." That single problem gets 15 s; everything else is
shortened.

### E. Middling site, nothing extreme — fixture (≈55 s)
All areas OKAY, no GOOD, no POOR → OKAY lines fill the story: score 62 ("solid foundations, some important gaps") → win: "on page one for
4 searches" (OKAY keywords, best available) → problems: "speed 61 on phones" · "Google profile 4.1 stars from 12 reviews" · "title a little
long, 2 images without a description" → quick fixes → CTA.

### F. Partial audit — 4 areas missing — fixture (≈40 s)
Hook warns first: "Some of our checks couldn't finish for this site, so this is a partial look." → score (from what was measured) →
1 win, 1–2 problems from real data → "Not measured" card lists speed, accessibility, Google rankings, Google profile → "Run the audit again
for the full picture" → CTA.

## 5. Storyboard — "pop" visual language

Dark Odito theme (#0a0a0f, cyan/purple accents) to match the Quick Audit page. Every element enters with a spring **pop** (scale 0.6 → 1.08 →
1, 12–16 frames), synced to the voice, with a soft pop/whoosh SFX and light background music ducked under the voice.

| Scene | Visual | When |
|---|---|---|
| Hook | browser bar types the domain, homepage screenshot slides in, hook text stamps on | always |
| Score | ring fills with count-up 0→68, grade word pops, 4 mini area dials burst out around it | always |
| Wins | green check cards pop in one by one with a ✓ stamp + confetti sparkle | if wins |
| Problems | red cards pop with a small shake, icon + 1-line fix chip slides out beneath | always (1–3) |
| Keywords | keyword chips fly into a "Google page 1" panel, position badges #1 #3 #8 pop, visits counter rolls | if keywords |
| Local | map pin drops with bounce, stars fill, review bubble pops "1 review" | if GBP data |
| Quick fixes | checklist ticks itself off, "3 quick fixes" counter | if any |
| Not measured | grey dashed cards with an hourglass pop in, labelled "Not measured yet" | if any area is NO DATA |
| CTA | "28 more pages · 39 more issues" counters, Odito logo, URL | always |

Formats: 16:9 (website/email) and 9:16 (Reels/Shorts) from the same scenes.

## 6. Old code to remove (after the new one renders)

Video project:
- `src/homepage-audit/` (whole folder: 11 scenes + ~30 components)
- `adapters/homepageAuditAdapter.js`, `narrations/homepageAuditNarration.js`
- `processors/homepageAuditProcessor.js` → **rewritten in place** (keeps the `HOMEPAGE_AUDIT` job type, so the backend, job system and the
  Quick Audit button need no change)
- `HomepageAuditVideo` registration in `src/WorkingRoot.tsx`, homepage slide types in `src/lib/types.ts`
- references in `scripts/capture-*.mjs`, `scripts/generate-render-props.js`; `shared/homepageAuditConstants.js` if nothing else uses it
- The Showreel only *mentions* the old composition in a comment — safe.

Kept: backend video service/routes, Job model, `HomepageVideoSection` on the Quick Audit page (status polling, player).

## 7. Things found that need a decision or a fix

1. **Voice budget for 100 videos.** ~800–1,000 characters per video ⇒ ~100k characters for 100 videos. The ElevenLabs key was a free plan
   when last checked (small monthly character quota, premade voices only — exact quota not re-checked). Options: paid ElevenLabs plan · OpenAI TTS (already a fallback in `audioService.js`) · no voice (music +
   big on-screen captions — popular for Reels).
2. **Generate only when the audit is complete** (performance, accessibility, keywords settled) — otherwise the video misses or misstates them.
3. Two videos on the dev audits are stuck in `PROCESSING`.
4. Audit-engine bugs that also affect the website/PDF: hreflang graded *high* for every single-language site; FAQ fails even with FAQPage
   schema; title/alt messages say "missing"/"many" when the real numbers are fine-ish; PageSpeed failures are stored as `completed`.
5. `audioService.js` logs the first 8 characters of the ElevenLabs key — better removed.

## 8. Build plan (after approval)

1. Story engine (facts → story → script) as pure TypeScript with tests over fixtures A–D + the real naxonify snapshot.
2. Scenes + pop animation kit + SFX/music; render previews of A and B for review.
3. New processor + voice; wire into the existing job; then delete the old code.
