# Odito Showreel: experimental motion-graphics cut

A standalone Remotion composition, **`OditoShowreel`** (1920×1080, 30 fps, 1980 frames = 66 s). It sits next to the existing data-driven compositions (`AuditVideo`, `HomepageAuditVideo`). Those were not changed; the only edit to existing code is registering the new composition in `src/WorkingRoot.tsx`.

## Render

```bash
node scripts/generate-showreel-score.mjs            # rebuild the soundtrack (≈5 s)
node scripts/generate-showreel-narration.mjs        # voice-over: only new/changed lines call ElevenLabs
npx remotion render src/index.ts OditoShowreel out/showreel/odito-showreel-1080p.mp4 --crf=16
npx remotion render src/index.ts OditoShowreel out/showreel/odito-showreel-preview-540p.mp4 --scale=0.5
node scripts/review-showreel-stills.mjs <dir> 20,140,470 0.5   # contact sheets of chosen frames (pre-render QA)
node scripts/review-showreel-video.mjs out/showreel/odito-showreel-1080p.mp4 <dir> 15   # rendered-file QA: dark/frozen-frame scan + beat sheets
node scripts/capture-odito-screens.mjs scripts/capture-odito-screens.plan.json  # refresh screens (app on :3000/:5000)
```

## Backup of the original

`backup/original-2026-11-03/` holds the full original `src/`, configs, `props.json` and `out/video.mp4`, plus the git HEAD it was taken from.

## Structure (`src/showreel/`)

| File | Role |
|---|---|
| `theme.ts` | Brand tokens (colours sampled from the logo file), fonts, 120 BPM beat grid, scene timeline |
| `data.ts` | Every number shown, with the screenshot it came from, plus element boxes for zooms/highlights |
| `components/ScreenCamera.tsx` | Virtual camera over a real screenshot: focus/zoom/3D tilt keyframes, velocity-based directional motion blur, drawn highlight reticles with labels and dimming |
| `components/Kinetic.tsx` | Kinetic type: `slam`, `rise`, `letters` (with optional letter shuffle), `wipe`; `Exit` split-tear/lift/blur |
| `components/Geometry.tsx` | Drawing grid, pulse rings, brand quadrant wipe, score rings, count-ups |
| `components/OditoLogo.tsx` | Logo build: the mark is rebuilt in SVG from the logo file's measured geometry, then cross-fades to the real PNG |
| `components/Hud.tsx` | Chapter tags, reel chrome (crop marks, timecode, progress), editorial stat blocks |
| `scenes/*` | Hook → Logo → Beyond SEO → Website intelligence → Technical/On-page/Speed → Off-page → AI search → Insights to action → Google integrations → Finale |
| `scripts/generate-showreel-score.mjs` | Original synthesised soundtrack: kick, bass, pads, arps, risers and impacts placed on the video's frame grid. No whoosh sounds on screen changes (removed at the user's request). |

## Narration

Ten short lines read by a female narrator: ElevenLabs stock voice **Sarah** (`EXAVITQu4vr4xnSDxMaL`, `eleven_multilingual_v2`), tuned for a natural read. Each line is sent with its neighbours as context so the delivery flows as one take. Set `SHOWREEL_VOICE_ID` to try Alice (`Xb7hH8MSUJpSbSDYk0k2`, British) or Matilda (`XrExE9yKIg1WjnnlVkGX`). The production `ELEVENLABS_VOICE_ID` is not used or changed. Each line starts on its scene and is checked to end before the next one. The music dips under the voice (about 10 dB voice-to-music, measured on the render). To change a line, edit `SCRIPT` in `scripts/generate-showreel-narration.mjs` and re-run it; it rewrites `src/showreel/narration.generated.ts`.

1. Search visibility is changing.
2. Meet Odito. AI-powered SEO and search visibility.
3. Google is only half the story now. AI assistants answer too.
4. Odito crawls every page, and brings every issue into one clear dashboard.
5. Technical checks. On-page SEO. Accessibility. Core Web Vitals. Measured, page by page.
6. See who links to you, and how strong those links really are.
7. And see how AI search reads your brand, with AISO, AEO and GEO scores.
8. Then move from insight to action, with AI-guided fixes.
9. Connect Search Console, Analytics and Business Profile.
10. Odito. One platform. Complete search intelligence.

## Real screens and data used

All screens were captured from the local app on 2026-11-03 for the **Naxonify-Com** project (naxonify.com, Naxonify's own site), at 2× density. No client project data is shown.

| Screen (`public/odito-screens/`) | Figures used |
|---|---|
| `dashboard.png` (Overview Dashboard) | SEO Health 62, AI Visibility 45, Performance 56, Technical Health 60; 71 pages crawled, 1,028 issues, 598 critical |
| `technicalchecks.png` | 10 checks, 1 critical, 3 warnings, 6 passed, Technical Health 60%; ARIA insight "+6 SEO Health points" (the app's own estimate) |
| `onpage.png` | 669 on-page SEO issues, 23 issue types, 71 pages; the "Fix with AI" column |
| `accessibility.png` | 359 accessibility issues, 10 issue types |
| `pagespeed.png` | Mobile performance 50, LCP 4.7 s |
| `backlinks.png` | Domain Rank 19/1000, 38 backlinks, 31 referring domains, 93.5% dofollow domains |
| `aiso.png` / `aeo.png` / `geo.png` | AISO 79, AEO 28, GEO 26; GPTBot, ClaudeBot and PerplexityBot cards marked PASS |
| `google.png` (Google Visibility) | The Search Console, Analytics and Business Profile connection cards |

Brand assets: `public/brand/` (the logo files from `frontend/public/logo`), `public/fonts/` (DM Sans from the frontend), and `public/ai-platforms/` (platform icons the project already had). The closing URL `oditoai.com` is the canonical domain used across `frontend/app`.

## Limitations

- **Keyword rankings, organic keywords, competitors:** Naxonify has no ranking or competitor data yet; those pages show empty states. They are left out rather than filled with invented numbers. The Off-page scene uses backlink data instead.
- **Google integrations are not connected** for this project, so the scene shows the real connection cards and says "Connects to Google", not live Search Console or GA data.
- **Google AI Overview** has no run yet for this project, so it is not shown.
- **Screenshots are point-in-time.** Re-run the capture script and update `data.ts` if the numbers change.
- **The scores are real and some are low** (AEO 28, GEO 26). They are presented as what Odito measured, not as achievements.
- **Fix with AI** is shown as the real button on the real list. The video does not depict a fix being applied.
