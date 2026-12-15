import { useEffect, useState } from "react";

import SoftAurora from "./SoftAurora";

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

// Soft aurora glowing out from behind the hero and canvas. The canvas itself is opaque,
// and the mask keeps only the outer left and right edges, fading top and bottom.
// Hidden on phones, where the side margins are too thin to show it.
export function ShowcaseAurora() {
  const dark = useIsDark();
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-0 bottom-16 -z-10 max-md:hidden"
      style={{
        maskImage:
          "linear-gradient(90deg, black, transparent 32%, transparent 68%, black), linear-gradient(180deg, transparent 4%, black 24%, black 80%, transparent)",
        maskComposite: "intersect",
        WebkitMaskComposite: "source-in",
      }}
    >
      <SoftAurora
        key={dark ? "dark" : "light"}
        lightMode={!dark}
        color1={dark ? "#f7f7f7" : "#9ea4ff"}
        color2="#535ae8"
        speed={0.4}
        // Height from the bottom of the box (0–1): centred on the canvas, which sits
        // above the entry cards.
        bandHeight={0.43}
        brightness={dark ? 1.35 : 1.4}
        opacity={dark ? 0.9 : 1}
        enableMouseInteraction={false}
        clickPulse={false}
      />
    </div>
  );
}
