import {
  AppShell,
  GlobalHeaderLayout,
  SidebarLayout,
  useLocation,
  useNavigate,
  useTheme,
} from "@tailor-platform/app-shell";
import { useEffect, useMemo, useState } from "react";
import { PREVIEW_BASE } from "../paths.ts";
import type { Offered } from "../studio/offered.ts";
import {
  applyCss,
  MESSAGE_TYPE,
  NAVIGATE_TYPE,
  READY_TYPE,
  type NavigateMessage,
  type PreviewLayout,
  type PreviewQuery,
  type ThemeMessage,
} from "./bridge.ts";

/**
 * Applies what the URL and the studio ask for. Light/dark goes through
 * AppShell's own `useTheme`, the same path an app user takes with the
 * appearance switcher; the scene goes through the app's router.
 */
const StudioBridge = ({
  query,
  offered,
  setLayout,
}: {
  query: PreviewQuery;
  offered: Offered;
  setLayout: (layout: PreviewLayout) => void;
}) => {
  const { setTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const kept = useMemo(() => {
    const q = new URLSearchParams();
    if (query.mode) q.set("mode", query.mode);
    if (query.layout) q.set("layout", query.layout);
    for (const name of offered) q.append("offer", name);
    if (query.theme) q.set("t", query.theme);
    const text = q.toString();
    return text ? `?${text}` : "";
  }, [query.mode, query.layout, query.theme, offered]);

  // Once, from the URL.
  useEffect(() => {
    if (query.scene) navigate({ pathname: `/${query.scene}`, search: kept }, { replace: true });
    if (window.parent !== window)
      window.parent.postMessage({ type: READY_TYPE }, window.location.origin);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // In its own tab the theme and the mode live in the address, so the address
  // keeps them through every navigation: it can be reloaded and shared. Inside
  // the studio the iframe's address is not seen and the studio owns the state.
  useEffect(() => {
    if (window.parent !== window || !kept) return;
    const current = new URLSearchParams(location.search);
    const wanted = new URLSearchParams(kept);
    // `offer` can be there more than once, so a key is compared and written with all of its values.
    const keys = [...new Set(wanted.keys())];
    if (keys.every((key) => String(current.getAll(key)) === String(wanted.getAll(key)))) return;
    for (const key of keys) {
      current.delete(key);
      for (const value of wanted.getAll(key)) current.append(key, value);
    }
    navigate({ pathname: location.pathname, search: `?${current}` }, { replace: true });
  }, [kept, location.pathname, location.search, navigate]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as ThemeMessage | NavigateMessage | undefined;
      if (!data) return;
      if (data.type === MESSAGE_TYPE) {
        applyCss(data.css);
        if (data.mode) setTheme(data.mode);
        if (data.layout) setLayout(data.layout);
      } else if (data.type === NAVIGATE_TYPE && data.path !== location.pathname) {
        navigate(data.path);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [setTheme, setLayout, navigate, location.pathname]);
  return null;
};

// AppShell's two stock layouts. "sidebar": the sidebar runs the full height and the header sits
// beside it. "header": one app header across the top, with the sidebar below it.
const App = ({ query, offered }: { query: PreviewQuery; offered: Offered }) => {
  const [layout, setLayout] = useState<PreviewLayout>(query.layout ?? "sidebar");
  // What the pages' guards read. The Brand roles page is listed only where the proposed output is offered.
  const contextData = useMemo(() => ({ offered }), [offered]);
  return (
    <AppShell title="Acme Trading" basePath={PREVIEW_BASE} contextData={contextData}>
      <StudioBridge query={query} offered={offered} setLayout={setLayout} />
      {layout === "header" ? <GlobalHeaderLayout /> : <SidebarLayout />}
    </AppShell>
  );
};

export default App;
