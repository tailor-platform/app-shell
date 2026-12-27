// Built at build time by vite.config.ts from packages/core/CHANGELOG.md.
declare module "virtual:recent-releases" {
  const releases: import("./home/releases").Release[];
  export default releases;
}
