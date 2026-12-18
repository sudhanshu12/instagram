import { loadFont as loadPlayfair } from "@remotion/google-fonts/PlayfairDisplay";
import { loadFont as loadJakarta } from "@remotion/google-fonts/PlusJakartaSans";

export const { fontFamily: SERIF_ITALIC } = loadPlayfair("italic", {
  weights: ["500", "600"],
  subsets: ["latin"],
});

export const { fontFamily: SANS_DISPLAY } = loadJakarta("normal", {
  weights: ["500", "600", "700", "800"],
  subsets: ["latin"],
});
