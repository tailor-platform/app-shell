import type { CSSProperties } from "react";
import { Text } from "@tailor-platform/app-shell";
import { roleSuffixes, statusRoles } from "./data.ts";

const surfaces = [
  { token: "background", bg: "bg-background", fg: "text-foreground", fgToken: "foreground" },
  { token: "card", bg: "bg-card", fg: "text-card-foreground", fgToken: "card-foreground" },
  {
    token: "popover",
    bg: "bg-popover",
    fg: "text-popover-foreground",
    fgToken: "popover-foreground",
  },
  { token: "muted", bg: "bg-muted", fg: "text-foreground", fgToken: "foreground" },
  {
    token: "secondary",
    bg: "bg-secondary",
    fg: "text-secondary-foreground",
    fgToken: "secondary-foreground",
  },
  { token: "accent", bg: "bg-accent", fg: "text-accent-foreground", fgToken: "accent-foreground" },
  {
    token: "sidebar",
    bg: "bg-sidebar",
    fg: "text-sidebar-foreground",
    fgToken: "sidebar-foreground",
  },
] as const;

export function SurfacesSection() {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {surfaces.map((s) => (
        <div
          key={s.token}
          className={`flex flex-col gap-1 rounded-lg border border-border p-4 ${s.bg} ${s.fg}`}
        >
          <Text.span variant="label-md">{s.token}</Text.span>
          <Text.span variant="body-sm">{s.fgToken} text</Text.span>
          <Text.span variant="body-sm" className="text-muted-foreground">
            muted-foreground text
          </Text.span>
          <Text.span variant="code-sm" className="mt-1 text-muted-foreground">
            border-border
          </Text.span>
        </div>
      ))}
    </div>
  );
}

const swatchStyle = (role: string, suffix: (typeof roleSuffixes)[number]): CSSProperties => {
  const v = (name: string) => `var(--${role}-${name})`;
  switch (suffix) {
    case "surface":
    case "surface-hover":
      return { background: v(suffix), color: v("text") };
    case "border":
      return { background: v("surface"), color: v("text"), border: `3px solid ${v("border")}` };
    case "solid":
    case "solid-hover":
      return { background: v(suffix), color: v("contrast") };
    case "text":
      return { background: v("surface"), color: v("text") };
    case "contrast":
      return { background: v("solid"), color: v("contrast") };
    case "indicator":
      return { background: "var(--card)", color: "var(--card-foreground)" };
  }
};

export function StatusRolesSection() {
  return (
    <div className="flex flex-col gap-4">
      {statusRoles.map((role) => (
        <div key={role} className="flex flex-col gap-2">
          <Text.span variant="label-md" className="capitalize">
            {role}
          </Text.span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {roleSuffixes.map((suffix) => (
              <div
                key={suffix}
                className="flex h-16 items-center justify-center gap-1.5 rounded-md border border-border px-1 text-center"
                style={swatchStyle(role, suffix)}
              >
                {suffix === "indicator" && (
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ background: `var(--${role}-indicator)` }}
                  />
                )}
                <Text.span variant="code-sm">
                  {role}-{suffix}
                </Text.span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
