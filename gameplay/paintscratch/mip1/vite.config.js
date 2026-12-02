import { parse as parseHtml } from "parse5";
import { defineConfig } from "vite";
import fs from "node:fs/promises";
import path from "node:path";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import { base64Packaging } from "./src/hooks/base64Packaging.js";

// Local servers have no ad-network bridge; keep this fallback out of builds.
function localMraidFallback() {
  const configureServer = (server) => {
    server.middlewares.use((req, res, next) => {
      const pathname = req.url?.split("?", 1)[0];
      if (
        (req.method !== "GET" && req.method !== "HEAD") ||
        !pathname?.endsWith("/mraid.js")
      ) {
        return next();
      }

      res.statusCode = 200;
      res.setHeader("Content-Type", "application/javascript");
      res.setHeader("Cache-Control", "no-store");
      res.end();
    });
  };

  return {
    name: "local-mraid-fallback",
    transformIndexHtml: {
      order: "post",
      handler(html) {
        // Vite makes this root-relative on explicit HTML/alias routes. Preserve
        // the host's exact bridge declaration without changing HMR or scripts.
        const document = parseHtml(html, { sourceCodeLocationInfo: true });
        const head = document.childNodes.find(node => node.tagName === "html")
          ?.childNodes.find(node => node.tagName === "head");
        const edits = (head?.childNodes || [])
          .filter(node => node.tagName === "script" && node.attrs.some(attr => attr.name === "src" && attr.value === "/mraid.js"))
          .map(node => node.sourceCodeLocation?.attrs?.src)
          .filter(Boolean);
        for (const location of edits.sort((a, b) => b.startOffset - a.startOffset)) {
          html = html.slice(0, location.startOffset) + 'src="mraid.js"' + html.slice(location.endOffset);
        }
        return html;
      },
    },

    apply: "serve",
    configureServer,
    configurePreviewServer: configureServer,
  };
}

// Reserve /creative.html for the last export; root uses normal Vite HMR.
function localCreativePreview() {
  return {
    name: "local-creative-preview",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!["GET", "HEAD"].includes(req.method)) return next();
        const pathname = req.url?.split("?", 1)[0];
        if (pathname === "/dev.html") {
          // Keep the existing development alias alongside the root page.
          req.url = "/index.html" + req.url.slice(pathname.length);
          return next();
        }
        if (pathname !== "/creative.html") return next();

        res.setHeader("Cache-Control", "no-store");
        try {
          const html = await fs.readFile(
            path.resolve(server.config.root, server.config.build.outDir, "index.html"),
          );
          res.statusCode = 200;
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          res.setHeader("Content-Length", html.length);
          res.end(req.method === "HEAD" ? undefined : html);
        } catch (error) {
          res.statusCode = error.code === "ENOENT" ? 503 : 500;
          res.setHeader("Content-Type", "text/plain; charset=utf-8");
          res.end(req.method === "HEAD" ? undefined :
            "Built creative unavailable. Run npm run build when an export is needed, then reload this page. Live development is available at /.");
        }
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [localMraidFallback(), localCreativePreview(), react(), tailwindcss(), viteSingleFile({ removeViteModuleLoader: true }), base64Packaging({
    // Reviewed adapters use the ORIGINAL HTML path; no source rewriting or patched copies.
    // The embedded card delegates its bridge; pagehide must tolerate its absence.
    endSceneCompatibility: {
      "src/assets/endscene/simplydraw_acslanot_sip_20261026_05_emily_product_pop_human_dt_none.html": {
        "sourceSha256": "e0a5eb38df4fc8e1280c3cd670f0448b74305af8923f678e8a0870a0d052f901",
        "replacements": [
          {
            "kind": "visibility",
            "find": "window.isMraidUsable.dispose?.();",
            "replace": "window.isMraidUsable?.dispose?.();"
          }
        ]
      }
    },
    // Reviewed existing custom localization/artwork; verify both scenes when changing languages.
    gameplay: ["en","ar","de","es","fr","it","nl","pl","pt","sv","tr"],
    endScenes: {
      "src/assets/endscene/simplydraw_acslanot_sip_20261026_05_emily_product_pop_human_dt_none.html": ["en","ar","de","es","fr","it","nl","pl","pt","sv","tr"],
    },
  })],
  build: {
    assetsInlineLimit: () => true,
    modulePreload: false,
  },
  server: {
    host: true,
  },
});
