import { createContext, type PropsWithChildren, type ReactNode, useContext, useMemo } from "react";
import { Outlet, createMemoryRouter, createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import type { RouteObject } from "react-router";
import { createContentRoutes, wrapErrorBoundary } from "./routes";
import { useAppShellConfig, type RootConfiguration } from "@/contexts/appshell-context";
import { createNavItemsLoader } from "@/routing/navigation";
import { DocumentHead } from "./document-head";

// ============================================================================
// Root Route
// ============================================================================

const RouterLayoutContext = createContext<ReactNode>(null);

const RouterLayout = () => useContext(RouterLayoutContext);

/**
 * Create the root route that combines navigation loading and error boundary
 * into a single RouteObject.
 */
const createRootRoute = ({
  modules,
  locale,
  basePath,
  errorBoundary,
  contentRoutes,
}: Pick<RootConfiguration, "modules" | "locale" | "basePath" | "errorBoundary"> & {
  contentRoutes: RouteObject[];
}): RouteObject => {
  // The root loader supplies sidebar items to every page. It must stay separate
  // from pathname-sensitive palette routes so navigation does not rerun all guards.
  const { loaderID: navItemsLoaderID, loader: navItemsLoader } = createNavItemsLoader({
    modules,
    locale,
    basePath,
  });
  // --- Children: wrap with error boundary when configured ---
  const routeChildren = errorBoundary
    ? [
        {
          element: <Outlet />,
          ErrorBoundary: wrapErrorBoundary(errorBoundary),
          children: contentRoutes,
        },
      ]
    : contentRoutes;

  return {
    id: navItemsLoaderID,
    loader: navItemsLoader,
    element: (
      <>
        <DocumentHead />
        <RouterLayout />
      </>
    ),
    children: routeChildren,
    // Hydration fallback is unused in CSR-only usage of AppShell.
    // Return null to silence hydration warnings.
    HydrateFallback: () => null,
  };
};

// ============================================================================
// RouterContainer
// ============================================================================

export type RouterContainerProps =
  | {
      memory?: false;
    }
  | {
      memory: true;
      initialEntries: Array<string>;
    };

// Small indirection so tests can observe router creation under react-router v8's
// ESM-only exports, which Vitest cannot spy on directly.
export const routerFactories = {
  createBrowserRouter,
  createMemoryRouter,
};

export const RouterContainer = (props: PropsWithChildren<RouterContainerProps>) => {
  const { children } = props;
  const {
    configurations: { modules, settingsResources, locale, basePath, errorBoundary },
  } = useAppShellConfig();
  const routes = useMemo(
    () => [
      createRootRoute({
        modules,
        locale,
        basePath,
        errorBoundary,
        contentRoutes: createContentRoutes({ modules, settingsResources }),
      }),
    ],
    [modules, settingsResources, locale, basePath, errorBoundary],
  );

  const basename = basePath ? "/" + basePath : undefined;
  const initialEntries = props.memory ? props.initialEntries : undefined;

  // Keep the router instance stable across auth-driven rerenders. Recreating the
  // router would re-run the root loader for the same location, which can cause
  // OAuth callback URLs to be processed more than once. Still rebuild when
  // route-defining inputs such as routes, basename, or initial entries change.
  const router = useMemo(
    () =>
      props.memory
        ? routerFactories.createMemoryRouter(routes, {
            basename,
            ...(initialEntries ? { initialEntries } : {}),
          })
        : routerFactories.createBrowserRouter(routes, {
            basename,
          }),
    [basename, initialEntries, props.memory, routes],
  );

  // Let the mounted route receive layout updates without resetting the router.
  return (
    <RouterLayoutContext.Provider value={children}>
      <RouterProvider router={router} />
    </RouterLayoutContext.Provider>
  );
};
