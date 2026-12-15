import type { ComponentProps } from "react";
import { cx } from "@/lib/cx";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full border px-5 py-2.5 text-sm font-medium transition-colors motion-reduce:transition-none no-underline";

const variants = {
  primary: "border-accent bg-accent text-bg hover:bg-[#33e2ff]",
  secondary: "border-line text-text hover:border-silver hover:bg-surface",
  ghost: "border-transparent text-text-secondary hover:text-text",
} as const;

type Props = ComponentProps<"a"> & { variant?: keyof typeof variants };

export function Button({ variant = "primary", className, children, ...rest }: Props) {
  return (
    // ...rest must be spread. It was not, which meant every prop on a Button - including href -
    // was silently dropped: both hero CTAs rendered as <a> elements with no destination. They
    // looked correct and did nothing when clicked.
    <a
      className={cx(base, variants[variant], className)}
      {...rest}
      {...(rest.target === "_blank" ? { rel: "noopener noreferrer" } : {})}
    >
      {children}
    </a>
  );
}
