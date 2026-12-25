// URLs for the editor and its standalone preview.
export const STUDIO_PATH = "/theme/";
/** The licence notices of the code in the studio's bundle, written by the build. */
export const NOTICES_PATH = "/theme/third-party-notices.txt";
export const PREVIEW_PATH = "/theme/preview/";

/** Scene IDs are values, not routes. Keep the order detail ID compatible with earlier preview links. */
export const SCENES = [
  { id: "components", label: "Components" },
  { id: "data-display", label: "Data display" },
  { id: "dashboard", label: "Dashboard" },
  { id: "orders", label: "Orders" },
  { id: "orders/PO-1042", label: "Order detail" },
  { id: "brand", label: "Brand roles" },
] as const;

export type Scene = (typeof SCENES)[number]["id"];
