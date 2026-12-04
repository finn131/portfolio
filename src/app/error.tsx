"use client";

import { ErrorView } from "@/components/layout/error-view";

export default function AppError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <ErrorView status={500} reset={reset} />;
}
