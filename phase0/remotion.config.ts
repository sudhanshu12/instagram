import { Config } from "@remotion/cli/config";

// Phase 0: local renders only. No Lambda, no cloud.
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setChromiumOpenGlRenderer("angle");
