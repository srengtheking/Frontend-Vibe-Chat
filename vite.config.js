import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          if (/pusher-js|laravel-echo/.test(id)) return "realtime";
          if (/framer-motion|motion-dom|motion-utils/.test(id)) return "motion";
          if (id.includes("@emotion") || id.includes("stylis"))
            return "emotion";
          if (id.includes("@mui/icons-material")) return "icons";
          if (id.includes("@mui/")) return "mui";
          if (/node_modules[\\/](react|react-dom|scheduler)[\\/]/.test(id))
            return "react";
          return "vendor";
        },
      },
    },
  },
  plugins: [react()],
});
