import { useState, type ReactNode } from "react";
import { createMemoryRouter, RouterProvider, UNSAFE_LocationContext } from "react-router";

/**
 * Gives a live example its own in-memory router, so examples that sync state to
 * the URL (e.g. `useURLCollectionVariables`) or navigate keep working inside a
 * canvas frame without touching the docs site's real address bar.
 *
 * React Router refuses to mount a router inside another one; clearing the
 * location context first marks this subtree as "outside" the site's router.
 */
export function IsolatedRouter({ children }: { children: ReactNode }) {
  const [router] = useState(() =>
    createMemoryRouter([{ path: "*", element: children }], { initialEntries: ["/"] }),
  );
  return (
    <UNSAFE_LocationContext.Provider value={null as never}>
      <RouterProvider router={router} />
    </UNSAFE_LocationContext.Provider>
  );
}
