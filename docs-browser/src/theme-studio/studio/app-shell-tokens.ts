// AppShell's own statement of which tokens a theme sets, read from the installed package.
import defaultCss from "@tailor-platform/app-shell/themes/default?raw";
import templateCss from "@tailor-platform/app-shell/themes/_template?raw";
import { readAppShell } from "../engine/tiers.ts";

export const APP_SHELL = readAppShell(templateCss, defaultCss);
