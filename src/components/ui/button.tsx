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

// Anchor-based only. There is no state-changing form in the initial release (PRD 1.5).
export function Button({ variant = "primary", className, ...rest }: Props) {
  return (
    <a
      className={cx(base, variants[variant], className)}
      {...(rest.target === "_blank" ? { rel: "noopener noreferrer" } : {})}
    />
  );
}
