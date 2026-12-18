import { Composition } from "remotion";
import { AISeoAgentsReel } from "./AISeoAgentsReel";
import { MuseAccountReel } from "./MuseAccountReel";
import {
  calculateDynamicReelMetadata,
  DEFAULT_DYNAMIC_PROJECT,
  DynamicLayercutReel,
  DynamicReelProjectSchema,
} from "./DynamicLayercutReel";
import { GithubListingsReel } from "./GithubListingsReel";
import { GscIndexingReel } from "./GscIndexingReel";
import { GscRegexReel } from "./GscRegexReel";
import {
  GSC_REGEX_DURATION,
  GSC_REGEX_FPS,
} from "./GscRegexReel/timeline";
import { MuseAIReel } from "./MuseAIReel";
import {
  PARENTING_REEL_DURATION,
  PARENTING_REEL_FPS,
  ParentingGratitudeReel,
} from "./ParentingGratitudeReel";
import {
  FATHER_REEL_DURATION,
  FATHER_REEL_FPS,
  PresentFatherReel,
} from "./PresentFatherReel";
import { ShreyaStyleReel } from "./ShreyaStyleReel";
import {
  SHREYA_REEL_DURATION,
  SHREYA_REEL_FPS,
} from "./ShreyaStyleReel/timeline";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="MuseAccountReel"
        component={MuseAccountReel}
        durationInFrames={1860}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          showCaptions: true,
        }}
      />
      <Composition
        id="DynamicLayercutReel"
        component={DynamicLayercutReel}
        calculateMetadata={calculateDynamicReelMetadata}
        schema={DynamicReelProjectSchema}
        durationInFrames={DEFAULT_DYNAMIC_PROJECT.durationInFrames}
        fps={DEFAULT_DYNAMIC_PROJECT.fps}
        width={1080}
        height={1920}
        defaultProps={DEFAULT_DYNAMIC_PROJECT}
      />
      <Composition
        id="GscRegexReel"
        component={GscRegexReel}
        durationInFrames={GSC_REGEX_DURATION}
        fps={GSC_REGEX_FPS}
        width={1080}
        height={1920}
        defaultProps={{
          showCaptions: true,
        }}
      />
      <Composition
        id="PresentFatherReel"
        component={PresentFatherReel}
        durationInFrames={FATHER_REEL_DURATION}
        fps={FATHER_REEL_FPS}
        width={1080}
        height={1920}
        defaultProps={{
          showCaptions: true,
        }}
      />
      <Composition
        id="ParentingGratitudeReel"
        component={ParentingGratitudeReel}
        durationInFrames={PARENTING_REEL_DURATION}
        fps={PARENTING_REEL_FPS}
        width={1080}
        height={1920}
        defaultProps={{
          showCaptions: true,
        }}
      />
      <Composition
        id="GithubListingsReel"
        component={GithubListingsReel}
        durationInFrames={1194}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          showCaptions: true,
        }}
      />
      <Composition
        id="GscIndexingReel"
        component={GscIndexingReel}
        durationInFrames={2740}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          showCaptions: true,
          showAvatar: true,
        }}
      />
      <Composition
        id="MuseAIReel"
        component={MuseAIReel}
        durationInFrames={2104}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          showSubtitles: true,
          accentColor: "#C4FF00",
        }}
      />
      <Composition
        id="AISeoAgentsReel"
        component={AISeoAgentsReel}
        durationInFrames={1754}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="ShreyaStyleReel"
        component={ShreyaStyleReel}
        durationInFrames={SHREYA_REEL_DURATION}
        fps={SHREYA_REEL_FPS}
        width={1080}
        height={1920}
        defaultProps={{
          showCaptions: true,
        }}
      />
    </>
  );
};
