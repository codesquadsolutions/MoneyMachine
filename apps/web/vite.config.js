import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { routeMetaPlugin } from "./vite-route-meta.js";

export default defineConfig({
  plugins: [react(), routeMetaPlugin()],
});
