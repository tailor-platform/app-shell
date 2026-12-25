import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Studio } from "./App.tsx";
import "./index.css";

export function mountStudio(entryUrl: string) {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <Studio entryUrl={entryUrl} />
    </StrictMode>,
  );
}
