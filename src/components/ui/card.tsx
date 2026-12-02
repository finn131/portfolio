import type { ComponentProps, ReactNode } from "react";
import { cx } from "@/lib/cx";

export function Card({ className, ...rest }: ComponentProps<"div">) {
  return (
    <div
      className={cx(
        "rounded-xl border border-line bg-surface p-6",
        className,
      )}
      {...rest}
    />
  );
}

export function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-full border border-line bg-surface-raised px-2.5 py-1 font-mono text-xs text-text-secondary">
      {children}
    </span>
  );
}
