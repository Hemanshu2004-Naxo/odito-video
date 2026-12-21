# App bugs found while building the report video

**List only. Nothing here has been fixed** (owner decision, 2026-12-09).
The video works around each one: the checker in `data/check.ts` marks the affected numbers "unreliable", and they are skipped.

## To fix (owner listed these on 2026-12-09)

| # | Bug | Where | Effect today | Suggested fix | Video workaround |
|---|---|---|---|---|---|
| 1 | **No read route for AI-crawler data.** `apiService.getAIAccessibility()` calls `GET /api/ai-visibility/projects/:id/ai-accessibility`, which doesn't exist (404). The data is stored (`DomainTechnicalReport.aiCrawlerSignals`, written by `POST /domain-technical-report` in `jobs/routes/jobRoutes.js`) but nothing serves it. | `frontend/lib/apiService.js` `getAIAccessibility`; backend has no matching route | Any caller gets a 404. No second source to verify the AISO crawler result. | Add a read-only GET that returns `aiCrawlerSignals` (and `llmsTxt`) for the project's latest technical report | Checker compares AISO with the Technical robots.txt check instead |
| 2 | **AISO empty `Disallow:` false positive.** An empty `Disallow:` (allow all, RFC 9309) is read as "block everything". | `python_workers/scraper/workers/ai_v2/extraction/crawlability.py` `_is_blocked` (~lines 49–91) | AISO crawlability 0, "0 of 5 AI crawlers", AISO 60 instead of ~81, AI Visibility 33 instead of ~40 (ASG; 2 of 172 projects) | Treat an empty Disallow value as no rule, then re-score affected projects | `ai.botsAllowed`, `area.aiso`, `area.aiVisibility` marked unreliable when the Technical page says robots.txt is fine |
| 3 | **On-Page card falls back to 0 with no audit.** `seoHealth = project ? Math.round(project.website_score \|\| 0) : null` | `frontend/app/app/dashboard/page-content.jsx:86` | A project with no audit shows On-Page **0** (red) | Show "No audit yet" when `website_score` is missing | Loader treats a missing score as no data, never 0 |
| 4 | **AEO bands disagree.** AEO page cards: ≥70 optimal / 40–69 needs work / <40 critical. Dashboard: ≥70 good / 50–69 fair / <50 poor. | `odito_backend/src/modules/ai_hub/controller/aiHubController.js:409` vs `frontend/lib/score-tone.js` | A 45 is "needs work" on the AEO page but "poor" on the dashboard | Use 70/50 on the AEO page (owner decision) | Video uses 70/50 |

## Found earlier (data-consistency audit), still open

| # | Issue | Where | Video workaround |
|---|---|---|---|
| 5 | Three "net keyword change" numbers: +542 (dashboard text: new + improved − declined − lost), +520 (movement strip: new − lost), and the change in monthly totals (e.g. −615) | Dashboard "Where your keywords rank" sentence; `MovementStrip.jsx:34` | Video uses monthly totals only, never says "net" |
| 6 | Dashboard header "Performance 25" is 70% mobile + 30% desktop, while the grid card "Performance 17" is mobile only. Same label. | `projectPerformance.service.js:60`; dashboard pillars | Video always says "mobile" / "desktop" |
| 7 | Dashboard "Your competitors" block says "No competitor data stored yet" although the Competitors page has stored data | Dashboard competitors section | Video reads the competitors dataset directly |
| 8 | Linking sites: card (summary, Nov 12) vs table (stored list, Nov 6) differ (1,271 vs 1,213) | Referring-domains datasets not refreshed by the overview scan | Video uses the card; checker logs it |
| 9 | Top linked pages "All" tab counts pages from the 5,000 stored backlinks, not the whole profile (374 vs 495) | `useTopPages.js`; a note was added on the page | Video uses `tp-counts` |
| 10 | Labs India-wide position vs tracked live check disagree for the same keyword (#1 vs #27) | Different sources and locations | Checker marks that keyword unreliable |
| 11 | Broken backlinks include links to pages that only refuse the link checker (403 from a CDN) but load for visitors | DataForSEO `broken_backlinks`; app groups 403 as `blocked` (`pageMetrics.js:45`) without checking the page loads | Video counts them as "blocked to checker" when odito's own audit loaded the URL |
| 12 | `ranked-keywords` accepts only `limit` 5/25/50/100/1000; other values give a 400 | domain-overview validator | Loader uses 5 |
