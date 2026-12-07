import React from "react";
import { Composition } from "remotion";
import { GithubListingsReel } from "./GithubListingsReel";
import type { ReelInputProps } from "./types";
// Default props = the example reel, so `npx remotion studio` and
// `npx remotion render GithubListingsReel out.mp4` work with no flags.
// Any other timeline: pass --props=<file> with { styleDNA, timeline }.
import timelineJson from "../examples/github-listings-reel.timeline.json";
import dnaJson from "../presets/obsidian.json";
import type { ProjectTimeline, StyleDNA } from "./types";

const timeline = timelineJson as unknown as ProjectTimeline;
const styleDNA = dnaJson as unknown as StyleDNA;

export const RemotionRoot: React.FC = () => {
  const defaultProps: ReelInputProps = { styleDNA, timeline };
  return (
    <>
      <Composition
        id="GithubListingsReel"
        // Remotion 4 Composition expects Record<string, unknown> props;
        // our component takes the stricter ReelInputProps.
        component={GithubListingsReel as unknown as React.ComponentType<Record<string, unknown>>}
        // Duration comes from the timeline passed via --props, not from
        // the example below: without this, every render was 810 frames
        // (27s) even for a 6s timeline, and the QA duration check failed.
        durationInFrames={timeline.durationFrames ?? 810}
        calculateMetadata={async ({ props }) => {
          const p = props as unknown as ReelInputProps;
          return { durationInFrames: p.timeline?.durationFrames ?? 810 };
        }}
        fps={timeline.fps}
        width={timeline.width}
        height={timeline.height}
        defaultProps={defaultProps}
      />
    </>
  );
};
