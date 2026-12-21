import { defineConfig } from "vite";

// BASE_PATH é definido no deploy do GitHub Pages (ex.: /find-in-leonida/).
export default defineConfig({ base: process.env.BASE_PATH || "/" });
