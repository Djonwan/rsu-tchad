import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const API = process.env.VITE_DEV_API ?? "http://localhost:8000";

export default defineConfig({
  // fileURLToPath convertit correctement le chemin sous Windows (lettre de lecteur, espaces, parenthèses).
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  server: {
    port: 5173,
    proxy: { "/api": API, "/media": API, "/sitemap.xml": API, "/robots.txt": API, "/partage": API },
  },
  build: { sourcemap: false, chunkSizeWarningLimit: 900 },
});
