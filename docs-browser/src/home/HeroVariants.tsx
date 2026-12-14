import { useEffect, useState } from "react";
import { CheckIcon, SwatchBookIcon } from "lucide-react";

import { Menu } from "@tailor-platform/app-shell";

// Versions of the home page, switchable from a floating button so
// they can be compared on real devices. The choice sticks per browser and can be
// shared with ?hero=<id>.

export type HeroVariant = "original" | "aurora" | "cards";

const VARIANTS: { id: HeroVariant; label: string; hint: string }[] = [
  { id: "original", label: "Original", hint: "Plain, no background effect" },
  { id: "aurora", label: "Aurora", hint: "Animated gradient on the sides" },
  { id: "cards", label: "Cards under canvas", hint: "Four ways in sits right below the canvas" },
];

const STORAGE_KEY = "docs-home-hero";
const isVariant = (v: unknown): v is HeroVariant => VARIANTS.some((o) => o.id === v);

export function useHeroVariant() {
  const [variant, setVariant] = useState<HeroVariant>(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("hero");
    if (isVariant(fromUrl)) return fromUrl;
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return isVariant(saved) ? saved : "original";
  });

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, variant);
    // Keep a shareable link in the address bar: ?hero=<id> reopens this version.
    const url = new URL(window.location.href);
    url.searchParams.set("hero", variant);
    window.history.replaceState(window.history.state, "", url);
  }, [variant]);

  return [variant, setVariant] as const;
}

// ✅ Reusable Component: round floating button that switches the version.
export function HeroSwitcher({
  value,
  onChange,
}: {
  value: HeroVariant;
  onChange: (v: HeroVariant) => void;
}) {
  return (
    <div className="fixed right-5 bottom-5 z-40">
      <Menu.Root>
        <Menu.Trigger
          render={
            <button
              type="button"
              aria-label="Switch page version"
              className="flex size-13 cursor-pointer items-center justify-center rounded-full bg-(--h-accent) text-white shadow-[0_8px_24px_rgb(83_90_232/0.45),inset_0_1px_0_rgb(255_255_255/0.25)] transition-transform hover:scale-105 active:scale-95"
            />
          }
        >
          <SwatchBookIcon className="size-5.5" aria-hidden />
        </Menu.Trigger>
        <Menu.Content>
          <Menu.Group>
            <Menu.GroupLabel>Page version</Menu.GroupLabel>
            <Menu.RadioGroup value={value} onValueChange={(v) => isVariant(v) && onChange(v)}>
              {VARIANTS.map((o) => (
                <Menu.RadioItem key={o.id} value={o.id} closeOnClick className="items-start py-2">
                  <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center">
                    <Menu.RadioItemIndicator>
                      <CheckIcon className="size-4" />
                    </Menu.RadioItemIndicator>
                  </span>
                  <span className="flex flex-col">
                    <span className="font-medium">{o.label}</span>
                    <span className="text-xs text-muted-foreground">{o.hint}</span>
                  </span>
                </Menu.RadioItem>
              ))}
            </Menu.RadioGroup>
          </Menu.Group>
        </Menu.Content>
      </Menu.Root>
    </div>
  );
}
