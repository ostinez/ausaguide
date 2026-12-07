import path from "path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vitest/config"
import { visualizer } from "rollup-plugin-visualizer"

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), visualizer({ filename: "bundle-report.html", gzipSize: true, brotliSize: true })],
  envPrefix: ["VITE_", "NEXT_PUBLIC_"],
  define: {
    "process.env.NEXT_PUBLIC_PAYMENTS_ENABLED": JSON.stringify(process.env.NEXT_PUBLIC_PAYMENTS_ENABLED ?? "false"),
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    target: "esnext",
    minify: "esbuild",
    cssMinify: true,
    sourcemap: false,
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return
          if (
            id.includes("/react/") ||
            id.includes("\\react\\") ||
            id.includes("/react-dom/") ||
            id.includes("\\react-dom\\") ||
            id.includes("/react-router") ||
            id.includes("\\react-router") ||
            id.includes("/scheduler/") ||
            id.includes("\\scheduler\\")
          ) {
            return "vendor-react"
          }
          if (id.includes("@supabase")) return "vendor-supabase"
          if (id.includes("recharts") || id.includes("d3-") || id.includes("victory-vendor")) {
            return "vendor-recharts"
          }
          if (id.includes("posthog-js")) return "vendor-posthog"
          if (id.includes("gsap")) return "vendor-gsap"
          if (id.includes("lucide-react")) return "vendor-icons"
          if (id.includes("date-fns")) return "vendor-date"
          if (id.includes("@vercel")) return "vendor-analytics"
          if (id.includes("motion")) return "vendor-motion"
          if (id.includes("@radix-ui") || id.includes("sonner")) return "vendor-ui"
        },
      },
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: "./src/setupTests.ts",
    exclude: ["**/node_modules/**", "**/tests/e2e/**"],
  },
})
