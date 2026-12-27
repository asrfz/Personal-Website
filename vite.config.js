import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { flightStatsDev } from "./server/flightStatsDev.js";

export default defineConfig({
  plugins: [react(), flightStatsDev()],
  build: {
    rollupOptions: {
      input: {
        archive: fileURLToPath(new URL("./index.html", import.meta.url)),
        classic: fileURLToPath(new URL("./classic.html", import.meta.url)),
      },
    },
  },
});
