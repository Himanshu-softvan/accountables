import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "ACCOUNTABLE_API_URL");
  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        "/api": env.ACCOUNTABLE_API_URL || "http://127.0.0.1:18001",
      },
    },
    test: {
      environment: "jsdom",
      globals: true,
      setupFiles: "./src/test/setup.ts",
    },
  };
});
