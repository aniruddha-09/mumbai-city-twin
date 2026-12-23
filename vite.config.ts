import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({ plugins: [react()], worker: { format: "es" }, build: { chunkSizeWarningLimit: 900 }, test: { testTimeout: 60000 } });
