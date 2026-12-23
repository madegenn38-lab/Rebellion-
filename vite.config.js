import { defineConfig } from "vite";

// Relative asset paths so the site also works from a sub-folder (e.g. GitHub Pages).
export default defineConfig({
  base: "./",
  server: { port: 5174, strictPort: true },
  preview: { port: 4174, strictPort: true },
});
