import { useEffect, useState } from "react";

import { AuroraCanvas, type AuroraColors } from "./AuroraCanvas";

// Follows the site's appearance switcher, which toggles `.dark` on <html>.
function useIsDark() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  useEffect(() => {
    const root = document.documentElement;
    const observer = new MutationObserver(() => setDark(root.classList.contains("dark")));
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);
  return dark;
}

const rgb = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16) / 255,
  parseInt(hex.slice(3, 5), 16) / 255,
  parseInt(hex.slice(5, 7), 16) / 255,
];

// The band cycles from brand blue #535ae8 through violet to rose; its densest light
// whitens toward a near-white core in dark mode and a periwinkle core in light mode.
const DARK: AuroraColors = {
  core: rgb("#f4f5ff"),
  edge: rgb("#535ae8"),
  accent: rgb("#9a6cf0"),
  rose: rgb("#d07ab8"),
};
const LIGHT: AuroraColors = {
  core: rgb("#9ea4ff"),
  edge: rgb("#535ae8"),
  accent: rgb("#9b7cf5"),
  rose: rgb("#d68ac4"),
};

// Aurora glowing out from behind the hero and canvas. The canvas itself is opaque,
// and the mask in home.css keeps only the outer left and right edges.
// Hidden on phones, where the side margins are too thin to show it.
export function ShowcaseAurora() {
  const dark = useIsDark();
  return (
    <div
      aria-hidden
      className="home-aurora pointer-events-none absolute inset-x-0 top-0 bottom-16 -z-10 max-md:hidden"
    >
      <AuroraCanvas
        className="size-full"
        colors={dark ? DARK : LIGHT}
        // Measured from the bottom of the box: centred on the canvas, which sits
        // above the entry cards.
        bandHeight={0.43}
        intensity={0.55}
        speed={0.45}
      />
    </div>
  );
}
