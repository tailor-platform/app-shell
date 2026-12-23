import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Studio } from "./App.tsx";
import "../shared/base.css";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Studio />
  </StrictMode>,
);
