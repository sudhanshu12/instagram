import { loadFont as loadOswald } from "@remotion/google-fonts/Oswald";
import { loadFont as loadJakarta } from "@remotion/google-fonts/PlusJakartaSans";
import { loadFont as loadPlayfair } from "@remotion/google-fonts/PlayfairDisplay";

export const { fontFamily: SANS_HERO } = loadJakarta("normal", {
  weights: ["500", "600", "700", "800"],
  subsets: ["latin"],
});

export const { fontFamily: CONDENSED_HERO } = loadOswald("normal", {
  weights: ["600", "700"],
  subsets: ["latin"],
});

export const { fontFamily: SERIF_ACCENT } = loadPlayfair("italic", {
  weights: ["500", "600"],
  subsets: ["latin"],
});
