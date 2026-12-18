import { Fragment, type ReactNode, useEffect, useRef } from "react";
import {
  BookOpenIcon,
  CodeXmlIcon,
  ComponentIcon,
  LayersIcon,
  LightbulbIcon,
  PanelsTopLeftIcon,
} from "lucide-react";
import ReactMarkdown from "react-markdown";

import {
  AppearanceSwitcher,
  AppShell,
  Badge,
  badgeVariants,
  buttonVariants,
  Card,
  defineModule,
  defineResource,
  GlobalHeaderLayout,
  Grid,
  Layout,
  Link,
  SidebarItem,
  SidebarSection,
  SidebarSeparator,
  Text,
  useAppShell,
  useAppShellScrollContainer,
  useLocation,
} from "@tailor-platform/app-shell";
import { name, repository, version } from "@tailor-platform/app-shell/package.json";

import { DocPage } from "./_lib/DocPage";
import logo from "./assets/logo.svg";
import { deploymentBadge } from "./deployment";
import { type DocUnit, units } from "./docs";
import HomePage from "./pages/page";
import { sectionForPath, sections } from "./sections";

// Declarative routing: the module/resource tree is derived from the same
// manifest the renderer already consumes (see docs.tsx). This dogfoods the
// declarative `modules` API — file-based routing is exercised by
// examples/vite-app — and lets docs-kit stop generating route stubs.

type Res = ReturnType<typeof defineResource>;

const CATEGORY_META: Record<string, { title: string; icon: ReactNode }> = {
  guides: { title: "Guides", icon: <BookOpenIcon /> },
  concepts: { title: "Concepts", icon: <LightbulbIcon /> },
  components: { title: "Components", icon: <ComponentIcon /> },
  patterns: { title: "UI Patterns", icon: <LayersIcon /> },
  pages: { title: "Page Templates", icon: <PanelsTopLeftIcon /> },
  api: { title: "API", icon: <CodeXmlIcon /> },
};
// Sidebar order; any category not listed falls to the end alphabetically.
const CATEGORY_ORDER = ["guides", "concepts", "components", "api", "patterns", "pages"];

function titleOf(u: DocUnit): string {
  return u.title ?? u.slug;
}

/** Build a category's resources, nesting slugs that carry a `/` (e.g.
 * `guards/hidden`) under a component-less grouping resource. */
function buildResources(catUnits: DocUnit[]): Res[] {
  const roots: Res[] = [];
  const groups = new Map<string, Res[]>();
  for (const u of catUnits.toSorted((a, b) => a.slug.localeCompare(b.slug))) {
    const segments = u.slug.split("/");
    const leaf = defineResource({
      path: segments.at(-1) ?? u.slug,
      component: () => <DocPage slug={u.slug} />,
      meta: { title: titleOf(u) },
    });
    if (segments.length === 1) {
      roots.push(leaf);
      continue;
    }
    const group = segments[0];
    const subs = groups.get(group) ?? [];
    subs.push(leaf);
    groups.set(group, subs);
  }
  for (const [group, subResources] of groups) {
    roots.push(
      defineResource({
        path: group,
        meta: { title: group.charAt(0).toUpperCase() + group.slice(1) },
        subResources,
      }),
    );
  }
  return roots;
}

const CARD_GRID_GAP = 3;
const CARD_GRID_MAX_COLUMNS = 3;
// Account for the gaps when sizing cards to cap the number of columns.
const CARD_GRID_COLUMNS = `repeat(auto-fill, minmax(min(100%, max(13rem, calc((100% - ${(CARD_GRID_MAX_COLUMNS - 1) * CARD_GRID_GAP} * var(--spacing, 0.25rem)) / ${CARD_GRID_MAX_COLUMNS}))), 1fr))`;

function SectionPage({ section }: { section: (typeof sections)[number] }) {
  const hasCategoryHeadings = section.categories.length > 1;
  return (
    <Layout className="mx-auto max-w-[88rem] px-4 md:px-8">
      <Layout.Header title={section.label} />
      <Layout.Column>
        <div className="space-y-6">
          {section.categories.map((category) => (
            <section key={category}>
              {hasCategoryHeadings && (
                <Text.h2 variant="heading-sm" className="mb-3">
                  {CATEGORY_META[category]?.title ?? category}
                </Text.h2>
              )}
              <Grid role="list" columns={CARD_GRID_COLUMNS} gap={CARD_GRID_GAP}>
                {units
                  .filter((unit) => unit.category === category)
                  .toSorted((a, b) => a.slug.localeCompare(b.slug))
                  .map((unit) => (
                    <div key={unit.route} role="listitem">
                      <Link
                        to={unit.route}
                        className="group block h-full rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        <Card.Root className="h-full min-h-16 gap-2 px-4 py-3 transition-colors group-hover:border-ring">
                          <Text.span variant="label-md" className="wrap-anywhere">
                            {titleOf(unit)}
                          </Text.span>
                          {unit.description && (
                            <div className="text-muted-foreground line-clamp-2 text-sm wrap-anywhere">
                              <ReactMarkdown
                                allowedElements={["p", "em", "strong", "code", "a"]}
                                components={{ a: ({ children }) => <>{children}</> }}
                                skipHtml
                              >
                                {unit.description}
                              </ReactMarkdown>
                            </div>
                          )}
                        </Card.Root>
                      </Link>
                    </div>
                  ))}
              </Grid>
            </section>
          ))}
        </div>
      </Layout.Column>
    </Layout>
  );
}

function buildModules(): ReturnType<typeof defineModule>[] {
  const byCategory = new Map<string, DocUnit[]>(sections.map(({ path }) => [path, []]));
  for (const u of units) {
    const list = byCategory.get(u.category) ?? [];
    list.push(u);
    byCategory.set(u.category, list);
  }
  const order = (c: string): number => {
    const i = CATEGORY_ORDER.indexOf(c);
    return i === -1 ? CATEGORY_ORDER.length : i;
  };
  return [...byCategory.keys()]
    .sort((a, b) => order(a) - order(b) || a.localeCompare(b))
    .map((category) => {
      const section = sections.find(({ path }) => path === category);
      return defineModule({
        path: category,
        meta: CATEGORY_META[category] ?? { title: section?.label ?? category },
        component: section ? () => <SectionPage section={section} /> : undefined,
        resources: buildResources(byCategory.get(category) ?? []),
      });
    });
}

const modules = buildModules();

function ResourceItems({ resources, basePath }: { resources: Res[]; basePath: string }) {
  return resources.map((resource, index) => {
    const path = `${basePath}/${resource.path}`;
    return resource.subResources?.length ? (
      <Fragment key={path}>
        {index > 0 && <SidebarSeparator />}
        <SidebarSection title={resource.meta.title}>
          <ResourceItems resources={resource.subResources} basePath={path} />
        </SidebarSection>
      </Fragment>
    ) : (
      <SidebarItem key={path} to={path} />
    );
  });
}

function DocsOutlet() {
  const { pathname, hash } = useLocation();
  const scrollRef = useAppShellScrollContainer();
  const previousPathname = useRef<string | null>(null);

  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    const changedPage = previousPathname.current !== pathname;
    previousPathname.current = pathname;

    if (hash) {
      let id = hash.slice(1);
      try {
        id = decodeURIComponent(id);
      } catch {
        // Keep the literal fragment if it is not valid percent encoding.
      }
      const target = document.getElementById(id);
      if (target && scroller.contains(target)) {
        target.scrollIntoView();
        return;
      }
    }

    if (changedPage) scroller.scrollTop = 0;
  }, [pathname, hash, scrollRef]);

  return <GlobalHeaderLayout.Outlet />;
}

const buildBadge = deploymentBadge(
  import.meta.env.DEV,
  { name, version, repositoryUrl: repository.url },
  import.meta.env.VITE_DOCS_DEPLOYMENT,
  import.meta.env.VITE_DOCS_PREVIEW_PR_NUMBER,
);

function DocsLayout() {
  const { title } = useAppShell();
  const { pathname } = useLocation();
  const activeSection = sectionForPath(pathname);

  return (
    <GlobalHeaderLayout
      body={
        <GlobalHeaderLayout.ContentContainer className="docs-content">
          <DocsOutlet />
        </GlobalHeaderLayout.ContentContainer>
      }
      header={
        <header className="flex min-h-14 shrink-0 flex-wrap items-center gap-2 border-b border-border px-3 py-2 sm:px-4 lg:flex-nowrap lg:gap-3 lg:py-0">
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2 rounded-sm focus-visible:outline-2 focus-visible:outline-ring"
          >
            <img src={logo} alt="" width={24} height={24} className="rounded-sm" />
            <Text.span variant="heading-sm">{title}</Text.span>
          </Link>
          <nav
            aria-label="Documentation section"
            className="order-last flex basis-full flex-wrap gap-1 lg:order-none lg:basis-auto"
          >
            {sections.map((section) => {
              const active = activeSection === section;
              return (
                <Link
                  key={section.path}
                  to={`/${section.path}`}
                  className={buttonVariants({
                    size: "sm",
                    variant: active ? "secondary" : "ghost",
                    className: "max-sm:px-2!",
                  })}
                  aria-current={active ? "location" : undefined}
                >
                  {section.label}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-2">
            {buildBadge.href ? (
              <a
                href={buildBadge.href}
                className={badgeVariants({
                  variant: buildBadge.variant,
                  className: "cursor-pointer! whitespace-nowrap hover:underline",
                })}
              >
                {buildBadge.label}
              </a>
            ) : (
              <Badge variant={buildBadge.variant}>{buildBadge.label}</Badge>
            )}
            <AppearanceSwitcher />
          </div>
        </header>
      }
      sidebar={
        <GlobalHeaderLayout.DefaultSidebar>
          {modules
            .filter((module) => activeSection.categories.includes(module.path))
            .map((module, index) => (
              <Fragment key={module.path}>
                {index > 0 && <SidebarSeparator />}
                <SidebarSection title={module.meta.title}>
                  <ResourceItems resources={module.resources} basePath={`/${module.path}`} />
                </SidebarSection>
              </Fragment>
            ))}
        </GlobalHeaderLayout.DefaultSidebar>
      }
    />
  );
}

const App = () => {
  return (
    <AppShell title="AppShell Docs" modules={modules} rootComponent={HomePage}>
      <DocsLayout />
    </AppShell>
  );
};

export default App;
