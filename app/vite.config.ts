import solid from "@solidjs/vite-plugin"
import { defineConfig } from "vite"

// Absolute paths to each page, without needing Node types here.
const page = (path: string) => decodeURIComponent(new URL(path, import.meta.url).pathname)

export default defineConfig({
  plugins: [solid()],
  optimizeDeps: { exclude: ["@ui-sdk/core"] },
  server: { port: 5173, strictPort: true, allowedHosts: ["caizo.exe.xyz"] },
  // One page each: / opens /flow (QR links go on to /app), /app is the booking app, /dashboard is the venue panel, /fabricator is the sign shop.
  build: {
    rollupOptions: {
      input: {
        index: page("index.html"),
        statemachine: page("statemachine/index.html"),
        flow: page("flow/index.html"),
        app: page("app/index.html"),
        dashboard: page("dashboard/index.html"),
        fabricator: page("fabricator/index.html"),
      },
    },
  },
})
