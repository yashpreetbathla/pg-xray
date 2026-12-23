import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { liveLab } from "./lab/vite-plugin.mjs";

// PG X-Ray runs Postgres in the browser (PGlite / WebAssembly), so this is a plain
// static site: `npm run build` → dist/ can be hosted anywhere (e.g. GitHub Pages).
export default defineConfig({
  base: "./",
  plugins: [react(), liveLab()],
  resolve: {
    alias: {
      "@shared": fileURLToPath(new URL("./shared", import.meta.url)),
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  // PGlite ships its own .wasm/.data assets; pre-bundling breaks their URLs.
  // Only index.html: postgres/src holds a whole source tree once built.
  optimizeDeps: { entries: ["index.html"], exclude: ["@electric-sql/pglite"] },
  worker: { format: "es" },
  server: { port: 5173, watch: { ignored: ["**/postgres/**"] } },
});
