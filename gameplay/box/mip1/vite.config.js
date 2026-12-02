import { parse as parseHtml } from "parse5";
import fs from "node:fs/promises";
import path from "node:path";
import { defineConfig } from "vite";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import { base64Packaging } from "./src/hooks/base64Packaging.js";

// Serve the built preview unchanged; Vite's HTML transforms add development URLs.
// Local servers have no ad-network bridge; keep these routes out of builds.
function localMraidFallback() {
  const configureServer = (server) => {
    server.middlewares.use((req, res, next) => {
      const pathname = req.url?.split("?", 1)[0];
      if (
        (req.method === "GET" || req.method === "HEAD") &&
        ["/dist/", "/dist/index.html"].includes(pathname)
      ) {
        const file = resolve(server.config.root, server.config.build.outDir, "index.html");
        readFile(file).then((html) => {
          res.statusCode = 200;
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          res.setHeader("Cache-Control", "no-store");
          res.setHeader("Content-Length", html.length);
          res.end(req.method === "HEAD" ? undefined : html);
        }).catch((error) => {
          res.statusCode = error.code === "ENOENT" ? 404 : 500;
          res.setHeader("Content-Type", "text/plain; charset=utf-8");
          res.end("Built preview unavailable. Run yarn build first.");
        });
        return;
      }
      if (
        (req.method !== "GET" && req.method !== "HEAD") ||
        !["/mraid.js", "/dist/mraid.js"].includes(pathname)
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

// https://vite.dev/config/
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

export default defineConfig({
  plugins: [localMraidFallback(), localCreativePreview(), react(), tailwindcss(), viteSingleFile({ removeViteModuleLoader: true }), base64Packaging({
    // Reviewed adapters use the ORIGINAL HTML path; no source rewriting or patched copies.
    endSceneCompatibility: {}, gameplay: "auto", endScenes: {} })],
  build: {
    assetsInlineLimit: () => true,
    modulePreload: false,
  },
  server: {
    host: true,
  },
});
