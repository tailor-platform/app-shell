import { type ReactNode, useState } from "react";
import {
  createMemoryRouter,
  RouterProvider,
  UNSAFE_LocationContext,
  UNSAFE_RouteContext,
} from "react-router";

const rootRouteContext = { outlet: null, matches: [], isDataRoute: false };

export function ExamplePreview({
  children,
  onFragment = (target) => target.scrollIntoView(),
}: {
  children: ReactNode;
  /** How to show the target of a `#fragment` link; scrolls to it by default. */
  onFragment?: (target: Element) => void;
}) {
  const [router] = useState(() => createMemoryRouter([{ path: "*", element: children }]));

  return (
    <div
      onClick={(event) => {
        // Router links have already handled their click. Block same-origin native
        // anchors, which would otherwise bypass the memory router.
        if (event.defaultPrevented) return;
        const anchor = event.target instanceof Element && event.target.closest("a[href]");
        if (!(anchor instanceof HTMLAnchorElement) || anchor.origin !== window.location.origin)
          return;
        event.preventDefault();
        const href = anchor.getAttribute("href");
        if (!href?.startsWith("#")) return;
        // Native fragments can still scroll within this preview.
        const fragment = href.slice(1);
        const destination = Array.from(event.currentTarget.querySelectorAll("[id]")).find(
          ({ id }) => id === fragment || encodeURIComponent(id) === fragment,
        );
        if (destination) onFragment(destination);
      }}
    >
      {/* testing's TestRouter wraps MemoryRouter, which also rejects nested routers.
          Reset the outer contexts before installing the preview's own router. */}
      <UNSAFE_LocationContext value={null!}>
        <UNSAFE_RouteContext value={rootRouteContext}>
          <RouterProvider router={router} />
        </UNSAFE_RouteContext>
      </UNSAFE_LocationContext>
    </div>
  );
}
