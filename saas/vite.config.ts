import path from "path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  root: path.resolve(__dirname, "client"),
  publicDir: path.resolve(__dirname, "client/public"),
  plugins: [react()],
  resolve: {
    preserveSymlinks: false,
    dedupe: [
      "react",
      "react-dom",
      "remotion",
      "@remotion/media",
      "@remotion/player",
      "@remotion/google-fonts",
      "zod",
    ],
  },
  server: {
    fs: {
      allow: [path.resolve(__dirname, "..")],
    },
    proxy: {
      "/api": "http://127.0.0.1:4100",
      "/media": "http://127.0.0.1:4100",
      "/exports": "http://127.0.0.1:4100",
    },
  },
});
