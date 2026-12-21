# ASG Eye Hospital: client report video, voiceover script

Step 2 of 3. **Status: draft for approval. Nothing is built in Remotion yet.**

- Main video: 2:00, 1920×1080, 30 fps. Reels cut: 60 s, 1080×1920 (Part 4 below).
- Voice: English, Indian-English, about 145 words per minute.
- Every number comes from [`asgReportData.ts`](asgReportData.ts) (read 2026-12-09 from the app's own API, no paid calls).
  The key is given after each number as `‹key›`.
- `[pause]` = 0.5–1.0 s of silence after a big number. Music: own synthesized track, 120 BPM (1 beat = 15 frames).

**Counting:** "written" = words as typed. "Spoken" = words as the voice says them, with numbers expanded
("8.7" = "eight point seven" = 3 words). Length = spoken words at 145 wpm + pauses.
Counted by script, not by hand.

---

## Hook options (0:00–0:06)

| # | Line | Written / spoken | Length |
|---|---|---|---|
| **A (recommended)** | "About 81,000 visits a month. [pause] A phone waits 8.7 seconds." | 10 / 14 | ≈ 6.5 s |
| B | "Over 1,200 searches put you on Google's page one. [pause] Over 2,000 links lead nowhere." | 14 / 15 | ≈ 6.8 s |
| C | "dragarwal.com shows up for two and a half times as many searches as you. [pause] Here's how to close the gap." | 19 / 20 | ≈ 8.8 s |

**Why A:** it sets up the whole video in one contrast (good reach, slow page). The main problem is also the first fix.
The on-screen text says this is Google's *lab test on a phone*, so the number isn't overstated.
C is the strongest for the later promo cut, but it's too long for 6 s and starts on someone else's name.

Data: A = `traffic.organicTraffic` (estimate) + `performance.lcpMobile`. B = `keywords.top10` + `backlinks.brokenBacklinks`. C = `competitor.keywordMultiplier`.

---

## Full script (hook A, ending A)

| Section | Time | Voiceover | Written / spoken | Spoken length |
|---|---|---|---|---|
| **Hook** | 0:00–0:06 | About 81,000 visits a month. ‹traffic.organicTraffic, est.› [pause] A phone waits 8.7 seconds. ‹performance.lcpMobile› | 10 / 14 | ≈ 6.5 s |
| **Big picture** | 0:06–0:20 | Your health check, across 12 areas. Strongest: On-Page, at 71. ‹areas.onPage› [pause] Weakest: GEO, at 13 ‹areas.geo›: how sure AI is that you're a real, local hospital. | 25 / 26 | ≈ 12.3 s |
| **What's working** | 0:20–0:42 | Good news first. About 81,000 visits a month come from Google. ‹traffic.organicTraffic, est.› [pause] Over 1,200 keywords sit on page one, ‹keywords.top10 = 1,274› and when people search ASG by name, you're first. ‹keywords.topBrand› Your linking sites are clean, too: spam score 6 out of 100. ‹backlinks.spamScore› [pause] | 40 / 44 | ≈ 20.2 s |
| **What's hurting** | 0:42.5–1:19.5 | Three things hold you back, all fixable. **Speed:** in Google's phone test, your main content takes 8.7 seconds to appear. ‹performance.lcpMobile› The target is 2.5. [pause] Real visitors see about 2.6, so you're close. ‹performance.fieldLcp› **Links:** 2,058 links land on error pages. ‹backlinks.brokenBacklinks› [pause] Most point at your homepage, which blocks the link checker: one server setting fixes them. ‹backlinks.homepage403Links› **AI search:** only 6 of your 165 headings ask a question, ‹aiSearch.questionH2› so AI has little to quote. (A 2.5 s music pause before "AI search" covers the Backlinks proof shot.) | 72 / 84 | ≈ 37.3 s + 2.5 s |
| **The gap** | 1:22–1:35 | Your top rival on Google: dragarwal.com. They rank for two and a half times as many keywords. ‹competitor.keywordMultiplier› [pause] Passing them takes about 50,000 more visits a month. ‹competitor.visitsToPass, est.› | 26 / 29 | ≈ 13.0 s |
| **Quick wins** | 1:35–1:48 | The good part: five fixes clear 74 percent of your page issues. ‹quickWins.top5Share› [pause] Two of them take one click once your WordPress site is connected. ‹quickWins.top5OneClickTypes› (On screen they're named: image descriptions, social profile links.) | 24 / 24 | ≈ 10.9 s |
| **Unlock + CTA** | 1:48–2:00 | One last step: connect Search Console, Analytics and your Business Profile. [pause] Next month, this report will show real clicks, real visitors, and real reviews. | 24 / 24 | ≈ 10.9 s |
| **Total** | | | **221 / 245** | **≈ 1:52 of speech** (the rest is music under the proof shots) |

The brief's budget was about 280 words. This uses 221 written (245 spoken) because the numbers are spoken
longer than they're written. That leaves space for the pauses and music hits.

### Terms explained in the voiceover
| Term | How the script explains it |
|---|---|
| GEO | "how sure AI is that you're a real, local hospital" |
| LCP | "your main content takes … to appear" (the letters "LCP" are never said; on screen only as a small label) |
| Page one | "page one" = Google's top 10 results |
| Spam score | "clean … spam score 6 out of 100" |
| Broken backlinks | "links land on error pages" |
| AEO | "headings that ask a question … AI has little to quote" |
| One-click fix | "take one click once your WordPress site is connected" (never "automatic": ASG has no WordPress connection today, and every fix needs approval) |

### Wording choices that keep it honest
- **Estimates:** "about" is used for traffic (81,000), visits needed (50,000) and real-visitor speed.
  The traffic value ($19.2K) isn't spoken: it's in USD and the app has no INR rate source.
- **8.7 s** is always called "Google's phone test". The real-visitor figure (2.6 s, Chrome field data) follows straight
  after, so the problem isn't made to sound scarier than it is.
- **The broken-links fix** isn't "redirects": 1,156 of the 2,058 point at the homepage, which turned away the backlink
  crawler with a 403 (CloudFront). The homepage works for people, so a CDN/bot rule is the fix.
  The voiceover says "one server setting".
- **Avoided on purpose** (see the open questions):
  - "AI assistants are blocked" and AISO crawlability 0: a known false positive.
  - Any "net keyword change": three different numbers exist.
  - The keyword "asg eye hospital near me": India-wide #1 vs #27 in the Jodhpur check.
- **The traffic drop:** the voiceover doesn't hide it. The traffic line in scene 3 shows the full window
  (Nov 2025 – Nov 2026) with the February peak (~185K) labelled on screen.
- **"Over 1,200" is spoken** instead of 1,274 to save time. The exact 1,274 is on screen.

---

## Ending options (1:48–2:00)

| # | Line | Written / spoken | Length |
|---|---|---|---|
| **A (recommended)** | "One last step: connect Search Console, Analytics and your Business Profile. [pause] Next month, this report will show real clicks, real visitors, and real reviews." | 24 / 24 | ≈ 10.9 s |
| B | "Three parts of this report are still empty. Connect your Google accounts, and next time we'll show who clicked, who visited, and what patients said." | 26 / 26 | ≈ 11.3 s |

**Why A:** it names the three exact things to connect, matching the three dashed cards on screen, and
ends on a promise the next report can keep. End card action: `[URL/action here]`, still to be supplied (see the open questions).

---

## Part 4: 9:16 Reels cut (60 s), "Top 5 issues"

Same scenes reframed vertical (1080×1920). Keep 250 px clear at top and bottom (safe area y 250–1670).
Hook (4 s) → #5 to #1 (9 s each) → "fix all 5" (5 s) → CTA (4 s) = 58 s + 2 s end-card hold.

| # | Time | Frames | Voiceover | Written / spoken | Length | Data |
|---|---|---|---|---|---|---|
| R0 Hook | 0:00–0:04 | 0–120 | "Five fixes between ASG and more patients." | 7 / 7 | ≈ 2.9 s | — |
| R1 #5 | 0:04–0:13 | 120–390 | "Number five: 54 images have no description. Google and screen readers can't tell what they show." | 16 / 17 | ≈ 7.5 s | `onPageIssueTypes[images_missing_alt_text]` (54 images, 6 pages) |
| R2 #4 | 0:13–0:22 | 390–660 | "Number four: GEO, 13 out of 100. AI can't read your address and opening hours." | 15 / 17 | ≈ 7.5 s | `areas.geo`, `aiSearch.geo` (LocalBusiness schema missing 3 of 3) |
| R3 #3 | 0:22–0:31 | 660–930 | "Number three: only 6 of 165 headings ask a question. AI assistants look for answers to quote." | 17 / 20 | ≈ 8.8 s | `aiSearch.questionH2` |
| R4 #2 | 0:31–0:40 | 930–1200 | "Number two: 2,058 links land on error pages. Most can be won back with one server setting." | 17 / 20 | ≈ 8.8 s | `backlinks.brokenBacklinks`, `backlinks.homepage403Links` |
| R5 #1 | 0:40–0:49 | 1200–1470 | "Number one: speed. In Google's phone test, your main content takes 8.7 seconds. The target is 2.5." | 17 / 21 | ≈ 9.2 s | `performance.lcpMobile` |
| R6 Fix all 5 | 0:49–0:54 | 1470–1620 | "Every one of these is fixable. Start with number one." | 10 / 10 | ≈ 4.1 s | — |
| R7 CTA | 0:54–0:58 (+2 s hold) | 1620–1800 | "Connect your Google accounts for next month's report." | 8 / 8 | ≈ 3.3 s | `google.*` (not connected) |
| **Total** | | | | **107 / 120** | **≈ 52 s** | |

**Order logic:** the countdown ends on the biggest problem (speed), which is also the hook of the main video.
That way the promo cut and the client cut tell the same story.

**Reels scene list (reframed from the 16:9 scenes):**
- R0: hook card (navy), "5 fixes" counter.
- R1: from S16 (top-5 list), "Images without descriptions" row enlarged, 54 counter.
- R2: from S13 (AI gauges), GEO gauge alone, full width.
- R3: from S13, AEO gauge + "6 of 165" bar.
- R4: from S9 (backlink overview), chain break + split bar 1,156 / 902.
- R5: from S8 (performance), LCP threshold bar turned vertical (the marker travels up past the 2.5 s tick).
- R6: the 5 items stacked, check chime per row.
- R7: three dashed "connect" cards stacked + CTA.
