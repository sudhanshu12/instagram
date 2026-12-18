import { loadFont as loadAnton } from "@remotion/google-fonts/Anton";
import { loadFont as loadJetBrains } from "@remotion/google-fonts/JetBrainsMono";
import { loadFont as loadOswald } from "@remotion/google-fonts/Oswald";
import { loadFont as loadPlayfair } from "@remotion/google-fonts/PlayfairDisplay";
import { loadFont as loadJakarta } from "@remotion/google-fonts/PlusJakartaSans";

export const { fontFamily: IMPACT_DISPLAY } = loadAnton("normal", {
  weights: ["400"],
  subsets: ["latin"],
});

export const { fontFamily: CONDENSED_HERO } = loadOswald("normal", {
  weights: ["600", "700"],
  subsets: ["latin"],
});

export const { fontFamily: SANS_CLEAN } = loadJakarta("normal", {
  weights: ["500", "600", "700", "800"],
  subsets: ["latin"],
});

export const { fontFamily: SERIF_ITALIC } = loadPlayfair("italic", {
  weights: ["600", "700"],
  subsets: ["latin"],
});

export const { fontFamily: MONO_TAG } = loadJetBrains("normal", {
  weights: ["500", "700"],
  subsets: ["latin"],
});
