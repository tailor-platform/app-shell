export const sections = [
  { path: "guides", label: "Guides", categories: ["guides", "concepts"] },
  { path: "components", label: "Components", categories: ["components", "api"] },
  { path: "patterns", label: "Patterns", categories: ["patterns", "pages"] },
];

export function sectionForPath(pathname: string) {
  const category = pathname.split("/")[1];
  return (
    sections.find(
      (section) => section.path === category || section.categories.includes(category),
    ) ?? sections[0]
  );
}
