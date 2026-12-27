import type { PreviewMode } from "./bridge.ts";

// shortcut: AppShell has no non-persistent appearance mode; replace this when it exposes one.
// This preview realm shares localStorage with Docs and the other preview. Intercept only the
// AppShell appearance key so the real shell cannot read or overwrite their preference.
export function isolateAppearance(initial: PreviewMode) {
  let storage: Storage;
  try {
    storage = window.localStorage;
  } catch {
    return;
  }
  let mode: string = initial;
  const key = "appshell-ui-theme";
  const { getItem, setItem } = Storage.prototype;
  Storage.prototype.getItem = function (name: string) {
    return this === storage && name === key ? mode : getItem.call(this, name);
  };
  Storage.prototype.setItem = function (name: string, value: string) {
    if (this === storage && name === key) mode = String(value);
    else setItem.call(this, name, value);
  };
}
