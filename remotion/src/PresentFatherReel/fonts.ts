import { loadFont as loadJetBrains } from "@remotion/google-fonts/JetBrainsMono";
import { loadFont as loadMontserrat } from "@remotion/google-fonts/Montserrat";
import { loadFont as loadJakarta } from "@remotion/google-fonts/PlusJakartaSans";

export const { fontFamily: HERO_DISPLAY } = loadMontserrat("normal", {
  weights: ["700", "800", "900"],
  subsets: ["latin"],
});

export const { fontFamily: HERO_ITALIC } = loadMontserrat("italic", {
  weights: ["600", "700", "800"],
  subsets: ["latin"],
});

export const { fontFamily: SANS_CLEAN } = loadJakarta("normal", {
  weights: ["500", "600", "700", "800"],
  subsets: ["latin"],
});

export const { fontFamily: SANS_ITALIC } = loadJakarta("italic", {
  weights: ["500", "600", "700"],
  subsets: ["latin"],
});

export const { fontFamily: MONO_TAG } = loadJetBrains("normal", {
  weights: ["500", "700"],
  subsets: ["latin"],
});
