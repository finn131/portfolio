"use client";

import { useSyncExternalStore } from "react";

// new Date() is unstable during prerender, so the server snapshot is null and the
// browser fills in the year after hydration.
const subscribe = () => () => {};
const getSnapshot = () => String(new Date().getFullYear());
const getServerSnapshot = () => null;

export function CopyrightYear() {
  const year = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return year ? <>{year}</> : null;
}
