import fs from "node:fs";
import path from "node:path";

import type { Plugin } from "vite";

import { NOTICES_PATH, PREVIEW_BASE, SCENES, STUDIO_PATH } from "./src/theme-studio/paths";
import { ORDERS } from "./src/theme-studio/preview/pages/orders/data";

// The site has three HTML entries:
//   /                 index.html                the docs
//   /theme/           theme/index.html          the Theme Studio (controls and the iframe host)
//   /theme/preview/   theme/preview/index.html  a real <AppShell> app, shown inside the iframe
export const themeStudioInputs = {
  themeStudio: "theme/index.html",
  themePreview: "theme/preview/index.html",
};

// Every address the preview app can be opened or reloaded at: the studio's scenes, and the detail
// page of each order that the Orders scene links to.
const previewPaths = [
  ...new Set([
    ...SCENES.map((scene) => scene.path),
    ...ORDERS.map((order) => `orders/${order.id}`),
  ]),
];

// The bundle is minified, so the licence notices of the code it contains (the values copied into
// engine/vendor, and the npm packages only the studio uses) are served as a text file next to it.
function thirdPartyNotices(root: string): string {
  const read = (file: string) => fs.readFileSync(path.resolve(root, file), "utf8").trim();
  const version = (name: string): string =>
    JSON.parse(read(`node_modules/${name}/package.json`)).version;
  const parts = [
    [
      "tailwindcss v3.4.17, the neutral colour values (copied)",
      "src/theme-studio/engine/vendor/LICENSE.tailwindcss.txt",
    ],
    ...["colorjs.io", "@radix-ui/colors", "@material/material-color-utilities"].map((name) => [
      `${name} ${version(name)} (npm)`,
      `node_modules/${name}/LICENSE`,
    ]),
  ];
  const rule = "=".repeat(72);
  return [
    "Theme Studio: third-party notices",
    "The Theme Studio includes code and data from the projects below.",
    ...parts.map(([title, file]) => `\n${rule}\n${title}\n${rule}\n\n${read(file)}`),
    "",
  ].join("\n");
}

/**
 * Serves the preview's HTML at every address of the preview app. The app owns a browser router, so
 * its scenes have their own addresses (/theme/preview/orders), but the host answers an unknown path
 * with the site's root index.html, which is the docs. The dev server rewrites those addresses; the
 * build writes a copy of the HTML at each of them.
 */
export function themeStudioEntries(): Plugin {
  let root = "";
  let outDir = "";
  return {
    name: "docs-app:theme-studio-entries",
    configResolved(config) {
      root = config.root;
      outDir = path.resolve(config.root, config.build.outDir);
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const pathname = (req.url ?? "").split("?")[0];
        if (pathname === NOTICES_PATH) {
          res.setHeader("content-type", "text/plain; charset=utf-8");
          res.end(thirdPartyNotices(root));
          return;
        }
        if (`${pathname}/`.startsWith(`/${PREVIEW_BASE}/`) && !path.extname(pathname)) {
          req.url = `/${PREVIEW_BASE}/index.html`;
        } else if (`${pathname}/` === STUDIO_PATH) {
          req.url = `${STUDIO_PATH}index.html`;
        }
        next();
      });
    },
    closeBundle() {
      const html = path.join(outDir, PREVIEW_BASE, "index.html");
      if (!fs.existsSync(html)) return;
      for (const previewPath of previewPaths) {
        const dir = path.join(outDir, PREVIEW_BASE, previewPath);
        fs.mkdirSync(dir, { recursive: true });
        fs.copyFileSync(html, path.join(dir, "index.html"));
      }
      fs.writeFileSync(path.join(outDir, NOTICES_PATH), thirdPartyNotices(root));
    },
  };
}
