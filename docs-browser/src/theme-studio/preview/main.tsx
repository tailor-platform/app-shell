import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { decodeInput } from "../engine/share.ts";
import { buildTheme } from "../engine/theme.ts";
import { offeredFrom } from "../studio/offered.ts";
import App from "./App.tsx";
import { applyCss, readQuery } from "./bridge.ts";
import { isolateAppearance } from "./isolate-appearance.ts";
import "../shared/base.css";
import "./index.css";

const query = readQuery(window.location.search);
// Read once, like the studio does: inside the studio the iframe's address loses its query on the first navigation.
const offered = offeredFrom(window.location.search);
// The mode in the URL is what AppShell reads as its saved setting, so the first paint is already right.
isolateAppearance(query.mode);
// A theme in the URL is applied before the first paint.
const input = decodeInput(query.theme);
if (input) applyCss(buildTheme(input).previewCss);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App query={query} offered={offered} />
  </StrictMode>,
);
