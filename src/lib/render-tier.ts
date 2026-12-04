// PRD 14.1 render tier. The decision is a pure function of device signals so it can be
// unit tested; reading those signals from the browser lives in readDeviceSignals and is
// covered by tests/e2e/d5.spec.ts.

export type DeviceSignals = {
  webgl: boolean;
  hardwareGpu: boolean;
  reducedMotion: boolean;
  finePointer: boolean;
  wideViewport: boolean;
};

export type HeroTier =
  /** Pointer-reactive loop. */
  | "animated"
  /** One frame, then the loop stops: still a rendered object, no continuous cost. */
  | "single-frame"
  /** Static gradient from the PRD 3.2 palette. */
  | "none";

export function heroTier(signals: DeviceSignals): HeroTier {
  if (!signals.webgl || signals.reducedMotion) return "none";
  if (!signals.finePointer || !signals.wideViewport) return "none";
  // A software GL renderer (SwiftShader, llvmpipe) draws this object slowly enough to show
  // up in interaction latency, so it gets one frame instead of a loop.
  return signals.hardwareGpu ? "animated" : "single-frame";
}

const softwareRenderer = /swiftshader|llvmpipe|softpipe|basic render|software|not available/i;

// Browsers that hide WEBGL_debug_renderer_info are treated as software: the fallback is
// always a hero that still looks complete.
export function isHardwareRenderer(renderer: unknown): boolean {
  return typeof renderer === "string" && !softwareRenderer.test(renderer);
}

export function readDeviceSignals(): DeviceSignals {
  const match = (query: string) => window.matchMedia(query).matches;
  const signals: DeviceSignals = {
    webgl: false,
    hardwareGpu: false,
    reducedMotion: match("(prefers-reduced-motion: reduce)"),
    finePointer: match("(pointer: fine)"),
    wideViewport: match("(min-width: 768px)"),
  };

  try {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2") ?? probe.getContext("webgl");
    if (!gl) return signals;
    signals.webgl = true;
    const debug = gl.getExtension("WEBGL_debug_renderer_info");
    signals.hardwareGpu = isHardwareRenderer(
      debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null,
    );
  } catch {
    return signals;
  }

  return signals;
}
