import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";
import { loadFont as loadSans } from "@remotion/google-fonts/PlusJakartaSans";

const sans = loadSans("normal", {
  weights: ["500", "600", "700", "800"],
  subsets: ["latin"],
});

const mono = loadMono("normal", {
  weights: ["500", "600", "700"],
  subsets: ["latin"],
});

export const SAVEO_SANS = sans.fontFamily;
export const SAVEO_MONO = mono.fontFamily;
