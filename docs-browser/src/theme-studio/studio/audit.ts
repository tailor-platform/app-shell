// Contrast audit. A hidden iframe holds only the default palette CSS plus the
// generated theme, so Chrome resolves var() chains, alpha and color-mix()
// exactly as in a real app.
import defaultCss from "@tailor-platform/app-shell/themes/default?inline";
import { PAIRS, type Pair } from "../engine/pairs.ts";
import type { Mode } from "../engine/model.ts";

export interface AuditRow {
  pair: Pair;
  mode: Mode;
  ratio: number;
  pass: boolean;
}

// The shell gradient's stops (engine/theme.ts, SHELL_STRUCTURE): the share of the base colour.
const SHELL_STOPS = [55, 45, 30, 15, 6, 0];
// The surfaces that are transparent with the shell gradient.
const SHELL_LAYERS = ["var(--background)", "var(--sidebar)"];

let frame: HTMLIFrameElement | null = null;

function ensureFrame(): Promise<HTMLIFrameElement> {
  if (frame?.contentDocument?.getElementById("probe")) return Promise.resolve(frame);
  return new Promise((resolve) => {
    const f = document.createElement("iframe");
    f.setAttribute("aria-hidden", "true");
    f.style.cssText = "position:absolute;width:0;height:0;border:0;visibility:hidden";
    f.srcdoc = `<!doctype html><html><head><style>${defaultCss}</style><style id="theme"></style></head><body><div id="probe"></div><div data-slot="sidebar"><div id="probe-sidebar"></div></div><canvas id="c" width="1" height="1"></canvas></body></html>`;
    f.addEventListener("load", () => {
      frame = f;
      resolve(f);
    });
    document.body.appendChild(f);
  });
}

const lum = ([r, g, b]: number[]) => {
  const f = (x: number) => {
    x /= 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};

export async function audit(css: string): Promise<AuditRow[]> {
  const f = await ensureFrame();
  const doc = f.contentDocument!;
  const win = f.contentWindow!;
  doc.getElementById("theme")!.textContent = css;
  const probes = {
    page: doc.getElementById("probe")!,
    sidebar: doc.getElementById("probe-sidebar")!,
  };
  const ctx = (doc.getElementById("c") as HTMLCanvasElement).getContext("2d", {
    willReadFrequently: true,
  })!;
  const resolve = (expr: string, scope: Pair["scope"]) => {
    const probe = probes[scope ?? "page"];
    probe.style.color = "";
    probe.style.color = expr;
    return win.getComputedStyle(probe).color;
  };
  const paint = (layers: string[], base: string) => {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 1, 1);
    for (const l of layers) {
      ctx.fillStyle = l;
      ctx.fillRect(0, 0, 1, 1);
    }
    return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3);
  };
  const rows: AuditRow[] = [];
  for (const mode of ["light", "dark"] as Mode[]) {
    doc.documentElement.classList.toggle("dark", mode === "dark");
    const base = mode === "dark" ? "#000" : "#fff";
    const shell = win.getComputedStyle(doc.documentElement).backgroundImage !== "none";
    const stops: (string | null)[] = shell
      ? SHELL_STOPS.map((pct) =>
          resolve(
            `color-mix(in srgb, var(--shell-gradient-base) ${pct}%, var(--shell-gradient-tint))`,
            undefined,
          ),
        )
      : [null];
    for (const pair of PAIRS) {
      const pg = resolve(pair.page, pair.scope);
      const bg = resolve(pair.bg, pair.scope);
      const fg = resolve(pair.fg, pair.scope);
      // The surfaces under the text, bottom first. When the pair sits directly on the page, the page
      // is painted once: painting a translucent surface twice would make it look more opaque.
      const surfaces: [string, string][] =
        pair.page === pair.bg
          ? [[pair.bg, bg]]
          : [
              [pair.page, pg],
              [pair.bg, bg],
            ];
      // With the shell gradient the page and the desktop sidebar are transparent, and the gradient is
      // beneath every surface. Measure on every stop of the gradient and keep the lowest ratio.
      const ratio = Math.min(
        ...stops.map((stop) => {
          const layers = stop
            ? [
                stop,
                ...surfaces
                  .filter(([expr]) => !SHELL_LAYERS.includes(expr))
                  .map(([, value]) => value),
              ]
            : surfaces.map(([, value]) => value);
          const a = lum(paint([...layers, fg], base));
          const b = lum(paint(layers, base));
          return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        }),
      );
      // Compare at full precision: rounding first would show 4.4976:1 as a pass of 4.5:1.
      rows.push({ pair, mode, ratio, pass: ratio >= pair.min });
    }
  }
  doc.documentElement.classList.remove("dark");
  return rows;
}
