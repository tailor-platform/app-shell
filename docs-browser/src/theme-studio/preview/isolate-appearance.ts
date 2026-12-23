// AppShell saves light/dark under one fixed localStorage key,
// "appshell-ui-theme" (packages/core/src/contexts/theme-context.tsx). Every
// AppShell app on the same origin shares it, so a preview that switches mode
// would also switch the docs site, and two previews side by side would
// overwrite each other.
//
// AppShell has no option to change or turn off that key. Until it has one,
// this keeps the key in memory for this document only: reads and writes of
// that single key never reach localStorage. Everything else is untouched.
import type { PreviewMode } from "./bridge.ts";

const KEY = "appshell-ui-theme";

export function isolateAppearance(initial: PreviewMode | null) {
  let value: string | null = initial;
  const proto = Storage.prototype;
  const getItem = proto.getItem;
  const setItem = proto.setItem;
  proto.getItem = function (key: string) {
    return this === window.localStorage && key === KEY ? value : getItem.call(this, key);
  };
  proto.setItem = function (key: string, next: string) {
    if (this === window.localStorage && key === KEY) {
      value = String(next);
      return;
    }
    setItem.call(this, key, next);
  };
}
