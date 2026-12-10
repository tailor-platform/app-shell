import * as React from "react";
import { Tabs as BaseTabs } from "@base-ui/react/tabs";

import { cn } from "@/lib/utils";
import { mergeRefs, useToolbarItem } from "../toolbar/toolbar";

type TabsVariant = "default" | "line" | "capsule";
type TabsSize = "xs" | "sm" | "default" | "lg";

const LIST_VARIANT_CLASSES: Record<TabsVariant, string> = {
  line: "astw:h-9 astw:gap-2",
  capsule: "astw:gap-0.5 astw:rounded-md astw:bg-black/5 astw:dark:bg-input/30 astw:p-1",
  default: "astw:text-muted-foreground astw:h-9 astw:gap-1",
};

const TAB_VARIANT_CLASSES: Record<TabsVariant, string> = {
  line: "astw:px-3 astw:py-1.5 astw:-mb-px astw:border-b-2 astw:border-transparent astw:data-active:border-primary astw:data-active:text-foreground",
  capsule:
    "astw:rounded-md astw:px-3 astw:has-[>svg:only-child]:px-0 astw:[&_svg:not([class*='size-'])]:size-4 astw:data-active:bg-card astw:dark:data-active:bg-input/60 astw:data-active:text-primary astw:data-active:shadow-sm",
  default:
    "astw:rounded-md astw:px-3 astw:py-1 astw:data-active:bg-primary/10 astw:data-active:text-primary",
};

// The `size` prop mirrors Button's height tiers. The min-height is a floor —
// content taller than it (e.g. a badge) still grows — while icon-only tabs
// (detected via `>svg:only-child`) also pick up a matching min-width so they
// stay square. Sizes only affect the `capsule` variant, whose track height is
// item min-height + the list's padding, keeping it aligned with a sibling Button:
// xs → 28px (h-7), sm → 32px (h-8), default → 36px (h-9), lg → 40px (h-10).
// Every tab is at least 24×24 (WCAG 2.5.8 target size), so `xs` keeps its 28px
// track by shrinking the list padding to `p-0.5` instead of a 20px tab.
const TAB_SIZE_CLASSES: Record<TabsSize, string> = {
  xs: "astw:min-h-6 astw:has-[>svg:only-child]:min-w-6",
  sm: "astw:min-h-6 astw:has-[>svg:only-child]:min-w-6",
  default: "astw:min-h-7 astw:has-[>svg:only-child]:min-w-7",
  lg: "astw:min-h-8 astw:has-[>svg:only-child]:min-w-8",
};

const TabsVariantContext = React.createContext<TabsVariant>("default");
const TabsSizeContext = React.createContext<TabsSize>("default");

// Only the props relevant to the Tabs abstraction are picked from BaseTabs.Root.
// Base UI-internal props are intentionally excluded so that upstream changes
// don't leak as breaking changes to consumers.
type RootProps = Pick<
  React.ComponentProps<typeof BaseTabs.Root>,
  "defaultValue" | "value" | "onValueChange"
> & {
  children: React.ReactNode;
  className?: string;
  variant?: TabsVariant;
  /**
   * Minimum size of the tabs, mirroring Button's height tiers. Only affects the
   * `capsule` variant, keeping its track aligned with a sibling Button and its
   * icon-only tabs square.
   */
  size?: TabsSize;
};

/**
 * The root component that manages tab selection state.
 *
 * @example
 * ```tsx
 * <Tabs.Root defaultValue="overview">
 *   <Tabs.List>
 *     <Tabs.Tab value="overview">Overview</Tabs.Tab>
 *     <Tabs.Tab value="projects">Projects</Tabs.Tab>
 *     <Tabs.Tab value="account">Account</Tabs.Tab>
 *   </Tabs.List>
 *   <Tabs.Panel value="overview">Overview content</Tabs.Panel>
 *   <Tabs.Panel value="projects">Projects content</Tabs.Panel>
 *   <Tabs.Panel value="account">Account content</Tabs.Panel>
 * </Tabs.Root>
 * ```
 */
function Root({ className, children, variant = "default", size = "default", ...props }: RootProps) {
  return (
    <TabsVariantContext.Provider value={variant}>
      <TabsSizeContext.Provider value={size}>
        <BaseTabs.Root
          data-slot="tabs"
          className={cn("astw:flex astw:flex-col astw:gap-2", className)}
          {...props}
        >
          {children}
        </BaseTabs.Root>
      </TabsSizeContext.Provider>
    </TabsVariantContext.Provider>
  );
}
Root.displayName = "Tabs.Root";

// The tablist itself scrolls, because Base UI scrolls that element to reveal
// the focused or active tab. The 4px padding (also the scroll-padding) keeps the
// focus ring from being clipped; the negative margin and wider max-width cancel it.
const LIST_CONTAINER_CLASSES =
  "astw:-m-[4px] astw:flex astw:max-w-[calc(100%+8px)] astw:overflow-x-auto astw:overflow-y-hidden astw:overscroll-x-contain astw:p-[4px] astw:[scroll-padding-inline:4px] astw:[scrollbar-width:none] astw:[&::-webkit-scrollbar]:hidden";

/**
 * Groups the individual tab buttons. Tabs stay on one row and scroll sideways
 * when they do not fit. `className` applies to the inner track.
 */
function List({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof BaseTabs.List>, "render">) {
  const variant = React.useContext(TabsVariantContext);
  const size = React.useContext(TabsSizeContext);
  return (
    <BaseTabs.List
      data-slot="tabs-list"
      {...props}
      render={<div className={LIST_CONTAINER_CLASSES} />}
    >
      <div
        data-slot="tabs-list-track"
        className={cn(
          "astw:relative astw:inline-flex astw:items-center astw:justify-center",
          LIST_VARIANT_CLASSES[variant],
          variant === "capsule" && size === "xs" && "astw:p-0.5",
          className,
        )}
      >
        {children}
      </div>
    </BaseTabs.List>
  );
}
List.displayName = "Tabs.List";

/** An individual interactive tab button that toggles the corresponding panel. */
function Tab({
  className,
  children,
  ref: forwardedRef,
  ...props
}: React.ComponentProps<typeof BaseTabs.Tab>) {
  const variant = React.useContext(TabsVariantContext);
  const size = React.useContext(TabsSizeContext);
  const ref = React.useRef<HTMLButtonElement>(null);
  useToolbarItem(ref, { handlesDirectionalKeys: true });

  return (
    <BaseTabs.Tab
      ref={mergeRefs(ref, forwardedRef)}
      data-slot="tabs-tab"
      className={cn(
        "astw:inline-flex astw:cursor-pointer astw:items-center astw:justify-center astw:whitespace-nowrap astw:text-label-md astw:transition-[color,box-shadow] astw:duration-200",
        "astw:text-muted-foreground",
        "astw:focus-visible:outline-ring/70 astw:focus-visible:ring-ring/50 astw:focus-visible:outline-1 astw:focus-visible:ring-[3px]",
        "astw:data-disabled:pointer-events-none astw:data-disabled:opacity-50",
        TAB_VARIANT_CLASSES[variant],
        variant === "capsule" && TAB_SIZE_CLASSES[size],
        className,
      )}
      {...props}
    >
      {children}
    </BaseTabs.Tab>
  );
}
Tab.displayName = "Tabs.Tab";

/** A panel displayed when the corresponding tab is active. */
function Panel({ className, children, ...props }: React.ComponentProps<typeof BaseTabs.Panel>) {
  return (
    <BaseTabs.Panel
      data-slot="tabs-panel"
      className={cn(
        "astw:focus-visible:outline-ring/70 astw:focus-visible:ring-ring/50 astw:focus-visible:outline-1 astw:focus-visible:ring-[3px]",
        className,
      )}
      {...props}
    >
      {children}
    </BaseTabs.Panel>
  );
}
Panel.displayName = "Tabs.Panel";

export const Tabs = {
  Root,
  List,
  Tab,
  Panel,
};
