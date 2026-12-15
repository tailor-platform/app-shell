export const sections = [
  { path: "guides", label: "Guide & Concepts", categories: ["guides", "concepts"] },
  { path: "components", label: "Components", categories: ["components"] },
  { path: "api", label: "API", categories: ["api"] },
  { path: "patterns", label: "UI Patterns", categories: ["patterns"] },
  { path: "pages", label: "Page Templates", categories: ["pages"] },
];

export function sectionForPath(pathname: string) {
  const category = pathname.split("/")[1];
  return (
    sections.find(
      (section) => section.path === category || section.categories.includes(category),
    ) ?? sections[0]
  );
}
