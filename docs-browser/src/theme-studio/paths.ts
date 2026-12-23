// URL layout of the Theme Studio inside the docs site, in one place.
// The docs own "/". The studio is a second HTML entry, and the preview
// is a third one that the studio shows in an iframe.
export const STUDIO_PATH = "/theme/";
/** The licence notices of the code in the studio's bundle, written by the build. */
export const NOTICES_PATH = "/theme/third-party-notices.txt";
/** AppShell's `basePath` for the preview app. No leading slash: AppShell prepends one. */
export const PREVIEW_BASE = "theme/preview";
export const PREVIEW_PATH = `/${PREVIEW_BASE}/`;

/**
 * The scenes of the preview app. `path` is the route under PREVIEW_PATH.
 * The build writes a copy of the preview's HTML at each of these paths (see
 * theme-studio-plugin.ts), so opening or reloading a scene's address works on a host
 * that has no rewrite rule for the preview.
 */
export const SCENES = [
  { path: "components", label: "Components" },
  { path: "data-display", label: "Data display" },
  { path: "dashboard", label: "Dashboard" },
  { path: "orders", label: "Orders" },
  { path: "orders/PO-1042", label: "Order detail" },
  { path: "brand", label: "Brand roles" },
] as const;
