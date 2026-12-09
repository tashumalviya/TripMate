import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ command }) => ({
  // "/static/" only for the production build so FastAPI can serve dist/assets
  base: command === "build" ? "/static/" : "/",
  plugins: [react()],
  server: {
    proxy: {
      "/api": "http://127.0.0.1:8000",
      "/health": "http://127.0.0.1:8000",
    },
  },
  build: {
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        inlineDynamicImports: true, // keeps html2pdf inside assets/app.js
        entryFileNames: "assets/app.js",
        chunkFileNames: "assets/app-[name].js",
        assetFileNames: (info) =>
          (info.name || "").endsWith(".css") ? "assets/app.css" : "assets/[name][extname]",
      },
    },
  },
}));
