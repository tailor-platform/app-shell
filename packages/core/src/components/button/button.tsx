import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { useRender } from "@base-ui/react/use-render";

import { cn } from "@/lib/utils";
import { mergeRefs, useToolbarItem } from "../toolbar/toolbar";

// `danger` and `subtle` are the current names. `destructive` and `secondary`
// are deprecated and are removed in the next major. `destructive` renders the
// same as `danger`. See decisions/semantic-color-roles.md.
const dangerClasses =
  "astw:bg-danger-solid astw:text-danger-contrast astw:shadow-xs astw:hover:bg-danger-solid-hover astw:focus-visible:ring-danger-solid/20 astw:dark:focus-visible:ring-danger-solid/40";

const buttonVariants = cva(
  "astw:inline-flex astw:cursor-pointer astw:items-center astw:justify-center astw:gap-2 astw:whitespace-nowrap astw:rounded-md astw:text-label-md astw:transition-all astw:disabled:pointer-events-none astw:disabled:opacity-50 astw:[&_svg]:pointer-events-none astw:[&_svg:not([class*='size-'])]:size-4 astw:shrink-0 astw:[&_svg]:shrink-0 astw:outline-none astw:focus-visible:border-ring astw:focus-visible:ring-ring/50 astw:focus-visible:ring-[3px] astw:aria-invalid:ring-danger-solid/20 astw:dark:aria-invalid:ring-danger-solid/40 astw:aria-invalid:border-danger-solid",
  {
    variants: {
      /** Visual style variant */
      variant: {
        default:
          "astw:bg-primary astw:text-primary-foreground astw:shadow-xs astw:hover:bg-primary/90",
        danger: dangerClasses,
        /** @deprecated Use `danger`. */
        destructive: dangerClasses,
        outline:
          "astw:border astw:border-border astw:bg-transparent astw:hover:bg-accent astw:hover:text-accent-foreground astw:dark:bg-input/30 astw:dark:border-input astw:dark:hover:bg-input/50",
        // Reads the neutral roles, like the neutral Badge. The fill is
        // `--neutral-solid`, which defaults to `--secondary`.
        subtle: "astw:bg-neutral-solid astw:text-neutral-contrast astw:hover:bg-neutral-solid/80",
        /**
         * @deprecated Use `subtle`. This variant still reads `--secondary`, so
         * a theme that sets `--secondary` and `--neutral-solid` to different
         * colours keeps its look.
         */
        secondary: "astw:bg-secondary astw:text-secondary-foreground astw:hover:bg-secondary/80",
        ghost:
          "astw:hover:bg-accent astw:hover:text-accent-foreground astw:dark:hover:bg-accent/50",
        link: "astw:text-primary astw:underline-offset-4 astw:hover:underline",
      },
      /** Button size */
      size: {
        default: "astw:h-9 astw:px-4 astw:py-2 astw:has-[>svg]:px-3",
        xs: "astw:h-7 astw:rounded-md astw:gap-1 astw:px-2.5 astw:text-label-sm astw:has-[>svg]:px-1.5",
        sm: "astw:h-8 astw:rounded-md astw:gap-1.5 astw:px-3 astw:has-[>svg]:px-2.5",
        lg: "astw:h-10 astw:rounded-md astw:px-6 astw:has-[>svg]:px-4",
        icon: "astw:size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    /** Custom element to render as (Base UI render prop) */
    render?: React.ReactElement;
  };

/**
 * A styled button component with multiple variants and sizes.
 *
 * @example
 * ```tsx
 * import { Button } from "@tailor-platform/app-shell";
 *
 * <Button variant="default">Click me</Button>
 * <Button variant="outline" size="sm">Small</Button>
 * <Button variant="danger">Delete</Button>
 * ```
 */
function Button({
  className,
  variant,
  size,
  render,
  children,
  ref: forwardedRef,
  ...props
}: ButtonProps) {
  const ref = React.useRef<HTMLElement>(null);
  useToolbarItem(ref);

  return useRender({
    defaultTagName: "button",
    render,
    ref: mergeRefs(ref, forwardedRef),
    props: {
      "data-slot": "button",
      className: cn(buttonVariants({ variant, size, className })),
      children,
      ...props,
    },
  });
}

export { Button, buttonVariants, type ButtonProps };
