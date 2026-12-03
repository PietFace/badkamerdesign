/**
 * Build for the Windows desktop app (Electron), separate from Lovable's web build.
 *   bun run build:desktop  →  desktop/renderer/
 * Same source code; only the root route and entry point differ (src/desktop/).
 */
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import tsConfigPaths from "vite-tsconfig-paths";

const desktopRoot = fileURLToPath(new URL("./src/desktop/root.tsx", import.meta.url));

/** routeTree.gen.ts imports ./routes/__root; the desktop app uses its own root without SSR shell. */
function desktopRootRoute(): Plugin {
  return {
    name: "badkamerschets-desktop-root",
    enforce: "pre",
    async resolveId(source, importer) {
      if (importer?.endsWith("routeTree.gen.ts") && source === "./routes/__root") return desktopRoot;
      return null;
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [desktopRootRoute(), tsConfigPaths(), tailwindcss(), react()],
  build: {
    outDir: "desktop/renderer",
    emptyOutDir: true,
    chunkSizeWarningLimit: 4000,
    rollupOptions: { input: "desktop.html" },
  },
});
