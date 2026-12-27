import type { OxlintConfig } from "oxlint";
import { noAstwPrefix } from "./rules/no-astw-prefix";
import { noDeprecatedTokens } from "./rules/no-deprecated-tokens";
import { noFieldControlInput } from "./rules/no-field-control-input";
import { noReactRouterImports } from "./rules/no-react-router-imports";
import { preferTextComponents } from "./rules/prefer-text-components";

export const plugin = {
  meta: { name: "@tailor-platform/app-shell" },
  rules: {
    "no-astw-prefix": noAstwPrefix,
    "no-deprecated-tokens": noDeprecatedTokens,
    "no-field-control-input": noFieldControlInput,
    "no-react-router-imports": noReactRouterImports,
    "prefer-text-components": preferTextComponents,
  },
};

export const recommended = {
  jsPlugins: ["@tailor-platform/eslint-plugin-app-shell"],
  rules: {
    "@tailor-platform/app-shell/no-astw-prefix": "error",
    "@tailor-platform/app-shell/no-deprecated-tokens": "warn",
    "@tailor-platform/app-shell/no-react-router-imports": "error",
  },
} satisfies OxlintConfig;

export { noAstwPrefix } from "./rules/no-astw-prefix";
export { noDeprecatedTokens } from "./rules/no-deprecated-tokens";
export { noFieldControlInput } from "./rules/no-field-control-input";
export { noReactRouterImports } from "./rules/no-react-router-imports";
export { preferTextComponents } from "./rules/prefer-text-components";
export default plugin;
