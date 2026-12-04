import assert from "node:assert/strict";
import test from "node:test";
import { heroTier, isHardwareRenderer, type DeviceSignals } from "../../src/lib/render-tier.ts";

// The tier decision is pure so it can be checked here; reading the signals from a browser
// is covered by tests/e2e/d5.spec.ts.
const base: DeviceSignals = {
  webgl: true,
  hardwareGpu: true,
  reducedMotion: false,
  finePointer: true,
  wideViewport: true,
};

test("a hardware GPU with a precise pointer gets the animated hero", () => {
  assert.equal(heroTier(base), "animated");
});

test("reduced motion or no WebGL gets the static gradient", () => {
  assert.equal(heroTier({ ...base, reducedMotion: true }), "none");
  assert.equal(heroTier({ ...base, webgl: false }), "none");
});

test("coarse pointers and phone viewports get the static gradient", () => {
  assert.equal(heroTier({ ...base, finePointer: false }), "none");
  assert.equal(heroTier({ ...base, wideViewport: false }), "none");
});

test("a software GL renderer gets one frame, not a loop", () => {
  assert.equal(heroTier({ ...base, hardwareGpu: false }), "single-frame");
});

test("renderer strings decide the GPU tier", () => {
  for (const software of [
    "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)",
    "llvmpipe (LLVM 15.0, 256 bits)",
    "Basic Render",
    null,
    undefined,
  ]) {
    assert.equal(isHardwareRenderer(software), false, String(software));
  }
  for (const hardware of [
    "ANGLE (NVIDIA, NVIDIA GeForce RTX 4070, OpenGL 4.5)",
    "ANGLE (Apple, ANGLE Metal Renderer: Apple M3)",
  ]) {
    assert.equal(isHardwareRenderer(hardware), true, hardware);
  }
});
