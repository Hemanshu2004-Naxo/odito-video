# From A to Z — Amazon spec ad (not affiliated with Amazon)

Everything on screen is drawn in code (Remotion / React). There is no AI video generation.
21.2 s at 60 fps, rendered as `AtoZ-16x9` (1920×1080) and `AtoZ-9x16` (1080×1920). The 9:16 version is a real re-layout, not a crop: a bigger phone, a tighter card fan and re-wrapped type.

## One line, one function
`LightLine.tsx` draws the orange light every time it appears: the slam, the search focus line, the card trace, the Buy Now fill edge, the city route, the smile on the box, the A→Z arrow and the hero slot. Paths come from `smileD` / `arcD` / `straightD`. All three share the same M‑C‑L structure, so they morph into each other with `interpolatePath`.

## Files
| file | what |
|---|---|
| `theme.ts` | beat sheet (seconds), palette, easing, shake |
| `AmazonLogo.tsx` | official logo paths (Wikimedia Commons), reversed for dark backgrounds; only moved, scaled, faded, masked or blurred |
| `SceneLogoPhone.tsx` | S1–S3: slam, search, card fan, Buy Now, fly-through |
| `SceneCity.tsx` | S4: night city, 3/4 swoop, route, pin, tracker card |
| `SceneDoor.tsx` | S5: doorstep, kraft box, smile cools into ink, "Delivered" notification |
| `SceneType.tsx` | S6–S8: "Everything you love." → "From A to Z.", hero hit, end card |
| `Phone.tsx` | titanium phone + dark-mode store UI (fictional store and products) |

## Rebuild
```
node scripts/atoz-prep-assets.cjs     # grain texture
node scripts/atoz-voice.mjs           # ElevenLabs VO (cached)
node scripts/atoz-score.mjs           # music + ~86 SFX + VO mix, stems, LUFS report
node scripts/atoz-stills.mjs 16x9 out/atoz-stills "0.2,4.3,10.6"   # contact sheet
npx remotion render src/index.ts AtoZ-16x9 out/atoz/AtoZ-16x9.mp4 --crf=16
npx remotion render src/index.ts AtoZ-9x16 out/atoz/AtoZ-9x16.mp4 --crf=16
```

## Deviations from the brief
- The brief asks for a Python 2.5D renderer. This project uses Remotion instead, because it was already set up here and this machine has no Pillow, OpenCV or ffmpeg on PATH.
- SF Pro is not installed on this machine, so the type uses Inter (800/700).
- There is no SFX library, so every SFX is synthesized in `atoz-score.mjs`.
- The voice is "Sarah", a stock ElevenLabs voice. Each line is voiced separately with its neighbours as context, not as one call with 2 takes.
- Loudness is measured in-script (BS.1770 K-weighting with gating). True peak is a 4× interpolation estimate, not a certified meter.
- Product photos are from Unsplash (headphones, watch, plant, mug, lamp). Photos showing other brands' logos were dropped.
