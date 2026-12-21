# ASG Eye Hospital: client report video, storyboard (16:9)

Step 2 of 3. **Status: draft for approval. Nothing is built in Remotion yet.**
Voiceover: [SCRIPT.md](SCRIPT.md). Data keys: [asgReportData.ts](asgReportData.ts).

**Format:** 1920×1080, 30 fps, 3,600 frames.
- Music: 120 BPM, so 1 beat = 15 frames and 1 bar = 60 frames. Every scene starts on a beat (a multiple of 15).
- **Type:** Manrope with tabular numbers.
  - Hero numbers 180 px (the 160–200 range).
  - Labels ≥ 28 px.
  - Body ≥ 32 px.
- **Colour:**
  - Navy `#0B1B4D` background for the rebuilt scenes, white cards with a 6 px coloured left border.
  - Status colours: red = critical only, amber = warning, green = passing, grey = not connected / no data.
  - Every status colour also gets an icon (✕ / ! / ✓ / plug) and a text label.
- **Safe area:** 96 px inside each edge (5%).
- **On-screen hold time** = max(1.5 s, characters ÷ 12).
- **Transitions:** only three are used, named per scene as
  - **PUSH**: camera push into a card
  - **MORPH**: shared-element number morph
  - **SIDEBAR**: sidebar highlight slide
- **SFX:** quiet number-settle click, card pop, check chime. No whooshes.

**Animation rules used below:**
- KPI: counter roll-up (24–36 f), then hold ≥ 45 f.
- Gauge: 270° arc with red 0–49 / amber 50–89 / green 90–100 bands, no needle.
- CWV: threshold bar with the target tick; the marker travels past it.
- Histogram: vertical bars + a "page 1" bracket, exact counts.
- Paired bars: you = navy, them = grey, multiplier label.
- Line: draw-on with the date window labelled.
- Grid: 4×3 cascade, strongest and weakest highlighted, no radar chart.
- Broken links: amber, one chain-break motion.
- Not connected: dashed grey card + plug icon + "connect to see …", 2 soft pulses max, never a fake chart.

---

## Scene table

| # | Scene | Time (s) | Frames | Voiceover | On-screen text (hold) | Data keys | Visual + camera | Animation | Out transition | Sound |
|---|---|---|---|---|---|---|---|---|---|---|
| S1 | Hook | 0.0–6.0 | 0–180 | "About 81,000 visits a month. [pause] A phone waits 8.7 seconds." | Left: **81.2K** "visits/month from Google (est.)" · Right: **8.7 s** "main content on a phone · Google lab test" (2.6 s each) | `traffic.organicTraffic` (est.), `performance.lcpMobile` | Rebuilt. Split screen, navy. Slow 2% drift in. | Left KPI roll-up 0→81,233 (30 f), "est." badge fades in. Right CWV bar: marker runs from 0 past the 2.5 s tick to 8.7 s, bar turns amber. | MORPH: 8.7 s shrinks into the Performance tile of the grid | Downbeat f0, settle click f36 and f120 |
| S2 | Big picture: Dashboard | 6.0–20.0 | 180–600 | "Your health check, across 12 areas. Strongest: On-Page, at 71. [pause] Weakest: GEO, at 13: how sure AI is that you're a real, local hospital." | "12 areas" (1.5 s) · "Strongest: On-Page 71" (1.8 s) · "Weakest: GEO 13" (1.5 s) | `areas.*`, `areaSummary` | Rebuilt **4×3 card grid** (same order as the dashboard). Then a 1.5 s real capture of `/app/dashboard` as proof. | Cards cascade in, 3 f apart. Scored cards show mini 270° gauges (On-Page 71 amber, Technical 50 amber, Performance 17 red, AEO 28 red, AISO 60 amber †, GEO 13 red, AI Visibility 33 red). Keyword Ranking card shows "3 tracked". Search Console / Analytics / Business Profile are dashed grey + plug. Accessibility is a grey "No score" card with a list icon. At f330 On-Page lifts (green outline + "Strongest" tag); at f420 GEO lifts (red outline + "Needs the most work" tag). | PUSH into the "Organic traffic" highlight on the real dashboard capture | Card pops on beats f180–f300, chime f330 |
| S3 | What's working: Domain overview | 20.0–30.0 | 600–900 | "Good news first. About 81,000 visits a month come from Google. [pause] Over 1,200 keywords sit on page one," | **81.2K** "est. visits/month" (2 s) · "Peak ~185K · Feb 2026" (1.8 s) · **1,274** "on page one" (1.5 s) | `traffic.organicTraffic`, `traffic.history`, `traffic.peakTraffic`, `keywords.buckets`, `keywords.top10` | Rebuilt. Top: KPI + 13-month line. Bottom: keyword position histogram. Camera tilts down at f750. | KPI roll-up (30 f) → line draws on (45 f), window label "Nov 2025 – Nov 2026", peak dot labelled. Histogram: 6 bars rise with exact labels 140 / 267 / 867 / 856 / 1,023 / 398; the "page 1" bracket spans the first three, then the bracket total 1,274 rolls up. | SIDEBAR slide to "All keywords" | Settle clicks f636, f822 |
| S4 | Quick: All keywords | 30.0–33.0 | 900–990 | "…and when people search ASG by name, you're first." | "#1 for your name" (1.5 s) | `keywords.topBrand` (rows 1, 3, 4 only) | **Capture** `/app/organic-keywords`, top-5 table. Push 105%. | Highlight box over "asg hospital · 1 · 74K", then "varanasi" and "jaipur" rows. The "near me" row stays dimmed (see the caveat). | SIDEBAR → Linking sites | Click f936 |
| S5 | Quick: Linking sites | 33.0–36.0 | 990–1080 | "Your linking sites are clean, too:" | **1,271** "sites link to you" (1.5 s) | `backlinks.linkingSites` | **Capture** `/app/referring-domains`, KPI strip. Push 105%. | Highlight 1,271 + "+105 new · −52 lost". | MORPH: 1,271 → spam card | — |
| S6 | Spam score | 36.0–38.5 | 1080–1155 | "…spam score 6 out of 100." | **6**/100 "Low · ✓" (1.5 s) | `backlinks.spamScore` | Rebuilt single gauge card. For spam score lower is better, so the band order is reversed here: the 0–29 band is green. Labelled "lower is better". | Arc fills to 6, green ✓ "Low". Hold 45 f. | SIDEBAR → Traffic | Chime f1110 |
| S7 | Quick: Traffic | 38.5–40.5 | 1155–1215 | (music) | "13 months of estimated traffic" (1.5 s) | `traffic.historyMeta` | **Capture** `/app/traffic-history` chart. | Highlight the Feb 2026 peak and Nov 2026. | SIDEBAR → Keyword ranking | — |
| S8 | Quick: Keyword ranking | 40.5–42.5 | 1215–1275 | (music) | "3 tracked keywords · #1 and #2 in Google" (1.5 s) | `keywords.tracked` | **Capture** `/app/keywords`, tracked table. | Highlight "blinking of right eye jodhpur · 1" and "best eyecare center near me · 2". | PUSH into the dashboard Performance card | — |
| S9 | What's hurting: Performance | 42.5–57.5 | 1275–1725 | "Three things hold you back, all fixable. Speed: in Google's phone test, your main content takes 8.7 seconds to appear. The target is 2.5. [pause] Real visitors see about 2.6, so you're close." (the last 1.2 s laps into S10) | "Fixable" pill (1.5 s) · "Mobile 17 · Desktop 44" (1.8 s) · "Main content (LCP): 8.7 s · target 2.5 s" (3.3 s) · "Real visitors: 2.6 s" (1.5 s) | `performance.mobileScore`, `desktopScore`, `lcpMobile`, `fieldLcp`, `tbtMobile` | Rebuilt. Two gauges (mobile, desktop), then a CWV threshold bar. Ends on a 1.5 s **capture** of `/app/pagespeed` as proof. | Gauges fill: 17 (red ✕ "Poor"), 44 (red ✕ "Poor"). CWV bar: tick at 2.5 s, the lab marker travels to 8.7 s (amber, "lab test"), then a second marker drops at 2.6 s (amber ! "real visitors · just over target"). | MORPH: 8.7 s → 2,058 | Settle clicks on the gauge stops, soft click at the tick |
| S10 | Backlink overview | 57.5–67.5 | 1725–2025 | "Links: 2,058 links land on error pages. [pause] Most point at your homepage, which blocks the link checker: one server setting fixes them." | **2,058** "links land on error pages · 13.1%" (2.6 s) · "1,156 → homepage (403 to the checker)" (2.9 s) · "Fixable: one CDN rule + redirects" (2.8 s) | `backlinks.brokenBacklinks`, `brokenShare`, `homepage403Links`, `backlinks.backlinks` | Rebuilt amber card. Ends on a 1 s **capture** of `/app/backlinks/overview` (health card). | Counter roll-up (30 f), amber ! icon. One chain-break motion (f1830). The bar splits 1,156 (homepage, labelled "CDN rule") / 902 (other pages, "redirects"). Green ✓ "fixable" stamp. | SIDEBAR → Top linked pages | Single low "clink" on the chain break, chime on ✓ |
| S11 | Quick: Top linked pages | 67.5–69.5 | 2025–2085 | (end of the line above) | "Homepage: 1,156 broken links" (1.5 s) | `backlinks.homepage403Links`, `linkedErrorPages` | **Capture** `/app/backlinks/top-pages`, "Error pages" tab, homepage row. | Highlight the status "403" + "1,156" cells. | SIDEBAR → Backlinks | — |
| S12 | Quick: Backlinks | 69.5–71.5 | 2085–2145 | (2.5 s music pause) | "15,731 backlinks" (1.5 s) | `backlinks.backlinks` | **Capture** `/app/backlinks/list`. | Highlight the total count. | PUSH into the dashboard "AI search" block | — |
| S13 | AI search scores | 71.5–82.0 | 2145–2460 | "AI search: only 6 of your 165 headings ask a question, so AI has little to quote." | "AI Visibility 33" · "AEO 28: ready to be the answer" · "AISO 60 †" · "GEO 13: known as a real business" (1.5 s each) · "6 of 165 headings are questions" (2.7 s) | `areas.aiVisibility`, `areas.aeo`, `areas.aiso` †, `areas.geo`, `aiSearch.questionH2`, `aiSearch.faqSchemaPages` | Rebuilt. 4 gauges in a row (AI Visibility = average of the other three, shown with a "=" bracket). | Gauges fill in sequence, 15 f apart: 33 red, 28 red, 60 amber †, 13 red. Then the AEO gauge pushes forward and a small bar "6 / 165" fills. | MORPH: 3,551 (your keyword count) flies to the Competitors bars | Settle click per gauge |
| S14 | The gap: Competitors | 82.0–94.5 | 2460–2835 | "Your top rival on Google: dragarwal.com. They rank for two and a half times as many keywords. [pause] Passing them takes about 50,000 more visits a month." | "dragarwal.com" (1.5 s) · "3,551 vs 8,879 keywords · 2.5×" (2.6 s) · "81.2K vs 131.6K est. visits" (2.3 s) · "Gap: ~50.3K visits/month" (2.0 s) | `competitor.*` | Rebuilt paired bars on a shared axis (you navy, them grey). Ends on a 1.5 s **capture** of `/app/competitors` (dragarwal.com row). | Pair 1 (keywords) grows, then the "2.5×" label pops. Pair 2 (est. traffic) grows, "1.6×". The gap segment is hatched navy with "~50.3K". "est." badge on pair 2. | SIDEBAR → On-Page | Settle clicks f2520, f2640 |
| S15 | Quick: On-Page | 94.5–96.5 | 2835–2895 | "The good part: five fixes…" | "39 On-Page issues" (1.5 s) | `audit.onPageIssues` | **Capture** `/app/onpage`. | Highlight the 39 count. | MORPH: 39 → the "29 of 39" fill | — |
| S16 | Quick wins | 96.5–104.0 | 2895–3120 | "…clear 74 percent of your page issues. [pause] Two of them take one click once your WordPress site is connected." | **74%** "29 of 39 issues" (1.5 s) · the 5 rows (each 1.5 s) · "One click after connecting WordPress" (3.0 s) | `quickWins.*`, `onPageIssueTypes` (top 5) | Rebuilt list of 5 cards: Social profile links (6), Insecure file (6), Author photo (6), Image descriptions (6), Article schema (5). | Rows pop in one per beat; a progress bar fills to 29/39 = 74%. Two rows get a navy "1-click" badge + plug icon ("after connecting WordPress"). No "automatic" wording. | SIDEBAR → Technical | Card pop per row, chime on 74% |
| S17 | Quick: Technical | 104.0–106.0 | 3120–3180 | (music) | "Technical: 5 of 10 checks pass" (1.5 s) | `audit.technicalChecks` | **Capture** `/app/technicalchecks`. | Highlight the pass/warn/critical summary. | SIDEBAR → Accessibility | — |
| S18 | Quick: Accessibility | 106.0–108.0 | 3180–3240 | (music) | "Accessibility: 6 issue types to fix" (1.5 s) | `audit.accessibilityTypes` | **Capture** `/app/accessibility`. | Highlight the issue-type count. | PUSH into the first dashed card | — |
| S19 | Unlock: not-connected fly-through | 108.0–116.0 | 3240–3480 | "One last step: connect Search Console, Analytics and your Business Profile." | "Connect to see …" per card (1.5 s) | `google.searchConsole`, `analytics`, `businessProfile`, `reviews`, `posts`, `aiSearch.questions`, `answersCitations`, `history`, `backlinks.anchors` | Rebuilt dashed grey cards on a slow lateral camera move, 9 cards: **Search Console** "clicks & searches", **Analytics** "real visitors", **Business Profile** "calls & directions", **Reviews** "what patients say", **Posts** "your updates", **Questions** / **Answers & citations** / **History** "run your 5 AI questions", **Anchors** "not collected yet". | Each card: plug icon, 2 soft pulses max. The 3 Google cards end up in front, larger. No charts. | MORPH: the 3 cards collapse into the CTA button | Soft pop per card |
| S20 | CTA | 116.0–120.0 | 3480–3600 | "Next month, this report will show real clicks, real visitors, and real reviews." | "Connect your Google accounts" + `[URL/action here]` (≥ 2.3 s) · footer "Data: DataForSEO, Lighthouse, odito site audit · Nov 4–Dec 4, 2026 · estimates marked est." | — | Rebuilt end card, odito logo. | Button scales in, then a final hold of 60 f. | — (end) | Final downbeat f3480, ring-out |

† **AISO 60** is the value in the app, but its crawlability 0 comes from a known false positive. Open question 1 decides whether S2/S13 show 60, show a re-scored value, or show the AISO gauge as "re-checking".
The voiceover never mentions AISO either way.

**Voiceover sync:** each line lands within ±1 s of its cut. Final sync happens in step 3 against the recorded voice.

---

## Page coverage checklist

| Sidebar page | Route | Where | Type |
|---|---|---|---|
| Dashboard | `/app/dashboard` | S2 (+ proof capture), S8→S9 / S12→S13 push-ins | **Full** |
| Performance | `/app/pagespeed` | S9 | **Full** |
| Domain overview | `/app/domain-overview` | S3 | **Full** |
| Competitors | `/app/competitors` | S14 | **Full** |
| Backlink overview | `/app/backlinks/overview` | S10 (+ S6 spam card) | **Full** |
| AI search scores (AI Visibility, AEO, AISO, GEO) | `/app/dashboard`, `/app/aeo-hub`, `/app/aiso`, `/app/geo-hub` | S13 (4 gauges) | **Full** |
| On-Page | `/app/onpage` | S15 | Quick |
| Technical | `/app/technicalchecks` | S17 | Quick |
| Accessibility | `/app/accessibility` | S18 | Quick |
| Traffic | `/app/traffic-history` | S7 | Quick |
| Keyword ranking | `/app/keywords` | S8 | Quick |
| All keywords | `/app/organic-keywords` | S4 | Quick |
| Backlinks | `/app/backlinks/list` | S12 | Quick |
| Anchors | `/app/backlinks/anchors` | S19 | **Moved to the fly-through:** no anchor data is stored, so a real capture would show an empty page (open question 3) |
| Linking sites | `/app/referring-domains` | S5 | Quick |
| Top linked pages | `/app/backlinks/top-pages` | S11 | Quick |
| Questions | `/app/google-ai-overview/questions` | S19 | Fly-through (no data) |
| Answers & citations | `/app/google-ai-overview/results` | S19 | Fly-through (no data) |
| History | `/app/google-ai-overview/history` | S19 | Fly-through (no data) |
| Search Console | `/app/google-visibility/search-console` | S19 | Fly-through (not connected) |
| Analytics | `/app/google-visibility/analytics` | S19 | Fly-through (not connected) |
| Business Profile | `/app/google-visibility/business-profile` | S19 | Fly-through (not connected) |
| Reviews | `/app/google-visibility/business-profile/reviews` | S19 | Fly-through (not connected) |
| Posts | `/app/google-visibility/business-profile/posts` | S19 | Fly-through (not connected) |
| *Left out (decision)* | Social Media, AI Agent | — | — |

All 24 pages are covered. One deviation: Anchors (empty) is in the fly-through instead of a quick shot.

---

## Real screen captures needed

Capture at **3840×2160** (1920×1080 viewport at device scale 2), so a 105–115% push-in stays sharp.
Use light theme and the signed-in ASG project. Hide the dev "N issues" badge. Use the same browser zoom for every shot.
The Reels cut reuses the same captures, cropped to 1080×1920 around the highlight.

| # | Route | State / filter | Highlight (box + label) | Used in |
|---|---|---|---|---|
| C1 | `/app/dashboard` | Top of page | "Summary across all 12 areas" grid, Organic traffic (est.) 81.2K | S2 |
| C2 | `/app/organic-keywords` | Default sort (traffic) | Rows "asg hospital", "asg eye hospital varanasi", "asg eye hospital jaipur" · position 1 | S4 |
| C3 | `/app/referring-domains` | Default | KPI 1,271 linking sites, +105 / −52 | S5 |
| C4 | `/app/traffic-history` | 12-month chart | Feb 2026 peak, Nov 2026 point | S7 |
| C5 | `/app/keywords` | Tracked table | "blinking of right eye jodhpur · 1", "best eyecare center near me · 2" | S8 |
| C6 | `/app/pagespeed` | Mobile tab | Score 17, LCP 8.7 s | S9 |
| C7 | `/app/backlinks/overview` | Live links | Broken backlinks 2,058 · 13.1%, "2,520 crawled pages return errors" card | S10 |
| C8 | `/app/backlinks/top-pages` | "Error pages" tab | Homepage row: status 403, 1,156 broken backlinks | S11 |
| C9 | `/app/backlinks/list` | Default | Total 15,731 | S12 |
| C10 | `/app/competitors` | Default | dragarwal.com row (2,040 shared keywords) | S14 |
| C11 | `/app/onpage` | Default | 39 issues, 27 high priority | S15 |
| C12 | `/app/technicalchecks` | Default | 10 checks: 5 passed, 3 warnings, 2 critical | S17 |
| C13 | `/app/accessibility` | Default | 6 issue types | S18 |

---

## Not used on purpose (data caveats)

| Item | Why |
|---|---|
| "0 of 5 AI crawlers / assistants blocked", AISO crawlability 0 | Known false positive (an empty `Disallow:` is read as block-all). Waiting on the fix. |
| Any "net" keyword change | Three different numbers in the app (+542, +520, −615) |
| "asg eye hospital near me" ranking | India-wide #1 vs #27 desktop / #52 mobile in the Jodhpur check |
| Traffic value $19.2K | USD only; no INR rate source. Not spoken; may appear small with "USD, est." only if you want it. |
| "Automatic fixes" | No WordPress connection exists for ASG. Fixes are one-click after connecting + approval. |
| Maps listing 4.7 ★ / 4,988 reviews | Seen in a SERP for the Jodhpur branch only, not from a connected Business Profile |
| Dashboard "Performance 25" | Weighted 70/30 score with the same label as the 17 card. The video uses 17 and 44. |
