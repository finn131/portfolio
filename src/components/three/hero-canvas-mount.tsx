"use client";

import dynamic from "next/dynamic";
import { useRef } from "react";
import { useHeroCanvas } from "@/hooks/use-hero-canvas";

// three.js is ~0.9 MB: imported only for browsers that pass the tier check, so reduced
// motion, touch devices, phone viewports, and software-GL clients never download it.
const HeroCanvas = dynamic(
  () => import("@/components/three/hero-object").then((m) => m.HeroCanvas),
  { ssr: false },
);

// The only client island of the hero, and it renders nothing on the server: the homepage
// shell stays a pure server component and hydration stays cheap on the devices that never
// see WebGL. It observes its own box, which is inset over the hero section, so the render
// loop pauses exactly when the hero leaves the viewport.
export function HeroCanvasMount() {
  const wrapper = useRef<HTMLDivElement>(null);
  const canvas = useHeroCanvas(wrapper);

  return (
    <div ref={wrapper} className="hero-canvas absolute inset-0 -z-10">
      {canvas ? <HeroCanvas loop={canvas.loop} onError={canvas.onError} /> : null}
    </div>
  );
}
