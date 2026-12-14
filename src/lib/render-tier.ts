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

  // Cheap signals first, GPU probe last. Creating a WebGL context is the single most expensive
  // thing in this function - measured at ~95 ms on a 4x-throttled CPU, because the driver has to
  // spin up a context and (under SwiftShader) a software rasterizer. On a phone viewport, a
  // coarse pointer, or with reduced motion the tier is already "none" by the pure function below,
  // so the probe would only build a context to immediately discard it. That cost used to land
  // inside hydration and inflate mobile TBT for nothing.
  const candidate = signals.finePointer && signals.wideViewport && !signals.reducedMotion;
  if (!candidate) return signals;

  try {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2") ?? probe.getContext("webgl");
    if (!gl) return signals;
    signals.webgl = true;
    const debug = gl.getExtension("WEBGL_debug_renderer_info");
    signals.hardwareGpu = isHardwareRenderer(
      debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null,
    );
    // Release the probe context: it exists only to read the renderer string, and leaving it
    // allocated keeps a GPU context alive against the browser's per-page limit.
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    return signals;
  }

  return signals;
}
