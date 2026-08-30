import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { sites } from "@openai/sites-vite-plugin";
import { copyFileSync, mkdirSync } from "node:fs";

const workerEntry = {
  name: "asolea-worker-entry",
  apply: "build",
  closeBundle() {
    mkdirSync("dist/server", { recursive: true });
    copyFileSync("server/index.js", "dist/server/index.js");
  },
};

export default defineConfig({
  plugins: [react(), sites(), workerEntry],
});
