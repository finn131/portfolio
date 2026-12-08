"use client";

import { useEffect } from "react";
import { initScrollReveal } from "@/lib/reveal-client";

// Mounts once per page to handle all data-reveal elements
export function RevealInit() {
  useEffect(() => {
    initScrollReveal();
  }, []);

  return null;
}