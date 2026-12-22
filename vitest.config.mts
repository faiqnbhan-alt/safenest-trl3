import path from "node:path";
import { defineConfig } from "vitest/config";

const root = import.meta.dirname;

export default defineConfig({
  resolve: { alias: { "@": path.resolve(root, "src"), "server-only": path.resolve(root, "tests/stubs/server-only.ts") } },
  test: {
    include: ["tests/unit/**/*.test.ts"],
    environment: "node",
    // Unit tests never reach the real API or the real database.
    env: { GEMINI_API_KEY: "", SAFENEST_DB: ":memory:" },
  },
});
