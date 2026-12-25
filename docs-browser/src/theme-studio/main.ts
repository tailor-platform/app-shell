import cssUrl from "./shared/base.css?url";

async function start() {
  const preview = document.getElementById("theme-preview");
  const stylesheet = document.createElement("link");
  stylesheet.rel = "stylesheet";
  stylesheet.href = cssUrl;
  const loaded = new Promise<void>((resolve, reject) => {
    stylesheet.onload = () => resolve();
    stylesheet.onerror = () => reject(new Error("Theme Studio styles could not be loaded"));
  });
  document.head.append(stylesheet);

  if (preview) {
    // Vite does not inject the React refresh preamble into a srcdoc document.
    if (import.meta.env.DEV && window.parent !== window) {
      await import("@vitejs/plugin-react/preamble");
    }
    const [{ mountPreview }] = await Promise.all([import("./preview/main.tsx"), loaded]);
    mountPreview(preview);
  } else {
    const [{ mountStudio }] = await Promise.all([import("./studio/main.tsx"), loaded]);
    mountStudio(import.meta.url);
  }
}

void start().catch((error: unknown) => {
  console.error(error);
  const root = document.getElementById("theme-preview") ?? document.getElementById("root");
  if (root) {
    root.setAttribute("role", "alert");
    root.textContent = "Theme Studio could not be loaded. Reload the page to try again.";
  }
});
