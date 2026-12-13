import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { flightStatsDev } from "./server/flightStatsDev.js";

export default defineConfig({
  plugins: [react(), flightStatsDev()],
});
