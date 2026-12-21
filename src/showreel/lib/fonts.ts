import { continueRender, delayRender, staticFile } from "remotion";
import { loadFont as loadJetBrains } from "@remotion/google-fonts/JetBrainsMono";

// Odito's app font is DM Sans (frontend/public/fonts/DM_Sans), copied to public/fonts.
const WEIGHTS: Array<[string, number]> = [
  ["DMSans-Regular.ttf", 400],
  ["DMSans-Medium.ttf", 500],
  ["DMSans-SemiBold.ttf", 600],
  ["DMSans-Bold.ttf", 700],
];

let loaded = false;

export const loadShowreelFonts = () => {
  if (loaded || typeof document === "undefined") return;
  loaded = true;
  loadJetBrains("normal", { weights: ["400", "500"], subsets: ["latin"], ignoreTooManyRequestsWarning: true });
  const handle = delayRender("Loading Odito brand font");
  Promise.all(
    WEIGHTS.map(([file, weight]) => {
      const face = new FontFace("Odito Sans", `url(${staticFile(`fonts/${file}`)})`, { weight: String(weight) });
      return face.load().then((f) => document.fonts.add(f));
    }),
  )
    .then(() => continueRender(handle))
    .catch((err) => {
      console.warn("Brand font failed to load", err);
      continueRender(handle);
    });
};
