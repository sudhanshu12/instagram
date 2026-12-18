import { loadFont as loadDotGothic } from "@remotion/google-fonts/DotGothic16";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadMontserrat } from "@remotion/google-fonts/Montserrat";
import { loadFont as loadPlayfair } from "@remotion/google-fonts/PlayfairDisplay";

const montserrat = loadMontserrat("normal", {
  weights: ["700", "800", "900"],
  subsets: ["latin"],
});

const playfairItalic = loadPlayfair("italic", {
  weights: ["700", "800"],
  subsets: ["latin"],
});

const inter = loadInter("normal", {
  weights: ["600", "700", "800"],
  subsets: ["latin"],
});

const dotGothic = loadDotGothic("normal", {
  weights: ["400"],
  subsets: ["latin"],
});

export const DISPLAY_SANS = montserrat.fontFamily;
export const DISPLAY_SERIF_ITALIC = playfairItalic.fontFamily;
export const BODY_SANS = inter.fontFamily;
export const DOT_MATRIX = dotGothic.fontFamily;
