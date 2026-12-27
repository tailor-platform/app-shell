import { expect, it } from "vitest";

it("loads Latin and Japanese fonts as separate assets from the public stylesheet", async () => {
  const inter = await document.fonts.load('500 16px "Inter Variable"', "AppShell");
  const noto = await document.fonts.load('500 16px "Noto Sans JP Variable"', "日本語");

  expect(inter.length).toBeGreaterThan(0);
  expect(noto.length).toBeGreaterThan(0);

  await expect
    .poll(() => {
      const paths = performance
        .getEntriesByType("resource")
        .map((entry) => new URL(entry.name).pathname);
      return {
        inter: paths.some((path) => /\/inter-latin-.*\.woff2$/.test(path)),
        noto: paths.some((path) => /\/noto-sans-jp-.*\.woff2$/.test(path)),
      };
    })
    .toEqual({ inter: true, noto: true });
});
