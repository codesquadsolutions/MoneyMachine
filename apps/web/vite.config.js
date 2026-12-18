import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { routeMetaPlugin } from "./vite-route-meta.js";

export default defineConfig({
  plugins: [react(), routeMetaPlugin()],
  server: {
    proxy: {
      // Local Vite → production API (reviews, feedback, checkout) when api/.env DB is unavailable.
      "/api": {
        target: "https://api.flipur.trade",
        changeOrigin: true,
        secure: true,
      },
    },
  },
});
