import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Text, type TextProps } from "@/components/text";

type TextVariant = NonNullable<TextProps["variant"]>;

const TONE_CLASS_NAME = {
  muted: "astw:text-muted-foreground",
  danger: "astw:text-danger-text",
} as const;

/** `undefined` falls back to the default message; `null` and booleans deliberately render nothing. */
function resolveStatusContent(content: ReactNode, fallback: ReactNode): ReactNode {
  return content === undefined ? fallback : content;
}

/** Whether resolved content renders anything, so callers can drop its surrounding spacing. */
function hasStatusContent(content: ReactNode): boolean {
  return content != null && typeof content !== "boolean";
}

/**
 * The shared rule for consumer-replaceable empty and error slots: strings get the
 * slot's tone, and any other node renders unchanged so it can carry its own layout.
 */
function StatusContent({
  content,
  fallback,
  tone = "muted",
  variant,
}: {
  content: ReactNode;
  fallback: ReactNode;
  tone?: keyof typeof TONE_CLASS_NAME;
  /** Text role for string content; omit to inherit the surrounding size. */
  variant?: TextVariant;
}) {
  const resolved = resolveStatusContent(content, fallback);
  if (typeof resolved !== "string") return <>{resolved}</>;
  return variant ? (
    <Text variant={variant} className={TONE_CLASS_NAME[tone]}>
      {resolved}
    </Text>
  ) : (
    <span className={cn(TONE_CLASS_NAME[tone])}>{resolved}</span>
  );
}

export { StatusContent, hasStatusContent, resolveStatusContent };
