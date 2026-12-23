import { useEffect, useEffectEvent } from "react";

/**
 * Calls `onRefresh` every `interval` ms while the page is visible, and once when the
 * user returns to it. The timer stops while the page is hidden.
 */
export function useRefresh(onRefresh: (() => void) | undefined, interval: number | false) {
  const refresh = useEffectEvent(() => onRefresh?.());
  const enabled = onRefresh !== undefined;

  useEffect(() => {
    if (!enabled) return;
    let timer: number | undefined;
    const start = () => {
      window.clearInterval(timer);
      if (interval !== false && interval > 0) {
        timer = window.setInterval(() => refresh(), interval);
      }
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        refresh();
        start();
      } else {
        window.clearInterval(timer);
      }
    };
    if (document.visibilityState === "visible") start();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [enabled, interval]);
}
