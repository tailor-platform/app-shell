import fs from "node:fs";
import path from "node:path";

import type { Plugin } from "vite";

import { NOTICES_PATH } from "./src/theme-studio/paths.ts";

// The iframe is a srcdoc; the preview HTML entry is only for opening it in its own tab.
export const themeStudioInputs = {
  themeStudio: "theme/index.html",
  themePreview: "theme/preview/index.html",
};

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

/** Serves the studio's third-party notices in development and in the built site. */
export function themeStudioNotices(): Plugin {
  let root = "";
  return {
    name: "docs-app:theme-studio-notices",
    configResolved(config) {
      root = config.root;
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const pathname = (req.url ?? "").split("?")[0];
        if (pathname === NOTICES_PATH) {
          res.setHeader("content-type", "text/plain; charset=utf-8");
          res.end(thirdPartyNotices(root));
          return;
        }
        next();
      });
    },
    writeBundle({ dir }) {
      if (dir) fs.writeFileSync(path.join(dir, NOTICES_PATH), thirdPartyNotices(root));
    },
  };
}
