"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

// Hero object: graphite shell, cyan core, silver node network (PRD 5.1 / 10.1).
// Built from primitives only; no authored asset, so nothing blocks the D4 15:00 cut.
// Pointer-driven rotation, damped, in the same limited range OrbitControls was clamped
// to. No drei dependency, so the hero chunk stays smaller.
// One frame is rendered with the object already turned, so a single-frame tier is not an
// axis-aligned silhouette.
//
// The composition reads as a signal core inside a networked system: the shell is the graphite
// housing, the core is the emitter, the point cloud is the surrounding node mesh. Three draw
// calls total, and the atmosphere comes from timing (breath, drift, parallax), not from more
// geometry.

// ~5.7 s cycle. Slow enough to read as a system idling rather than a loading spinner.
const BREATH_SPEED = 1.1;
// Nodes drift against the group's pointer turn. The shell itself never idle-spins: an object
// that rotates on its own clock reads as a turntable toy, which is the one thing this must not
// look like.
const NODE_SPIN = 0.03;
// The hero type is centred and nearly full-bleed, so anything placed at the origin sits behind
// the name and reads as a watermark. The object is composed as a small artifact in the empty
// band under the CTA row instead: a specimen the type sits above, not a texture behind it.
//
// The numbers are derived, not taste: at camera z=7 and fov 35 the visible half-height is
// 2 * 7 * tan(17.5deg) / 2 = 2.2 world units. The node cloud is the widest element at
// 1.7 * scale, so BASE_Y - 1.7 * scale must stay above -2.2 or the cage clips off the bottom
// edge (it did, at the first scale). 0.36 keeps ~0.1 units of margin, and the top of the cloud
// stops just under the CTA row.
//
// The x offset is composition, not drift: a centred artifact under centred type is a symmetric
// stack, which reads as a template. Nudging it off-axis gives the hero the asymmetric editorial
// balance the reference work uses. It is small on purpose - the type stays the axis.
const BASE_X = 0.55;
const BASE_Y = -1.66;
const OBJECT_SCALE = 0.30;

// Scroll-out beat.
//
// The old version only receded the group by 0.25 units and turned it a little, which is a drift,
// not a beat - nothing about the scene changed in a way a visitor would remember. This is the
// disperse recipe instead: as the hero leaves, the cage expands and fades, the node cloud spreads
// wider than the cage, and the core flares once before dying out. The system lets go of its core.
//
// Every value is a multiplier applied in useFrame to the authored base, so the resting frame is
// byte-identical to what shipped before; nothing moves until the visitor scrolls.
const SHELL_SCALE_MAX = 1.38;
const SHELL_OPACITY_BASE = 0.15;
const NODE_SCALE_MAX = 1.95;
const NODE_OPACITY_BASE = 0.55;
const CORE_OPACITY_BASE = 0.85;
// The core flares in the first third of the scroll-out, then fades. A single hump, not a fade:
// the flare is the punctum, and it only reads if it peaks before the object dissolves.
const FLARE_PEAK = 0.32;

function HeroObject() {
  const group = useRef<THREE.Group>(null);
  const shell = useRef<THREE.Mesh>(null);
  const glow = useRef<THREE.Sprite>(null);
  const hotspot = useRef<THREE.Mesh>(null);
  const nodes = useRef<THREE.Points>(null);
  // Scroll progress lives in a ref: the listener writes, useFrame reads. Reading
  // documentElement.scrollTop inside the frame loop would force a layout flush on every
  // rendered frame, which is the one cost this choreography cannot afford.
  //
  // Two values, on purpose. `scroll` is the raw 0..1 position; `eased` is the damped version the
  // scene actually renders from. Driving the beat straight from the raw scroll makes every wheel
  // tick land 1:1 and the dissolve reads as mechanical; the damped value lets the object lag the
  // page by a beat, which is what makes it feel like it has mass.
  const scroll = useRef(0);
  const eased = useRef(0);
  // Vertical anchor for the object, expressed as a fraction of the viewport height and updated
  // from the DOM once per resize. A fixed world offset cannot work here: at fov 35 and a fixed
  // camera distance the visible world height is constant (~4.4 units) regardless of the viewport,
  // so a laptop at 700px tall shows the same world slice in fewer pixels - the object lands on the
  // CTA row and clips off the bottom. Reading the CTA's real position and mapping it into world
  // units is the only version that holds at every height.
  const anchorY = useRef(BASE_Y);
  // Object scale also adapts. Below ~800px viewport height the band under the CTA row is
  // physically smaller than the object: at 700px there are 141px of space and the object needs
  // 162px, so no offset can make it fit - it has to shrink. Measured against the real gap rather
  // than a media query, so it holds for any height including resized windows.
  const objectScale = useRef(OBJECT_SCALE);
  const scaleApplied = useRef(false);

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      // Divided by 0.7 viewport, not 1.0. The canvas loop pauses once the hero is ~100px out of
      // view, and at scrollY = innerHeight the hero is already gone: a beat that finishes exactly
      // as the object leaves the screen is a beat nobody sees. Finishing at 70% of a viewport
      // means the dissolve completes while the object is still on screen, and the last 30% is the
      // empty hero scrolling away.
      scroll.current = THREE.MathUtils.clamp(
        window.scrollY / (window.innerHeight * 0.7),
        0,
        1,
      );
    };

    // Anchor the object just below the CTA row, in world units. The camera looks down -Z at a
    // fixed distance, so world Y maps linearly to screen Y; converting the CTA's bottom edge
    // through that mapping keeps the object in the empty band under the buttons at any viewport
    // height. Half of VISIBLE_HALF is the top of the frame, so:
    //   worldY = VISIBLE_HALF - (pxFromTop / viewportHeight) * VISIBLE_HEIGHT
    // then subtract the object's own half-extent to sit below the row rather than on it.
    const VISIBLE_HALF = 2.2; // 2 * 7 * tan(17.5deg) / 2 at camera z=7, fov 35
    const measure = () => {
      const cta = document.querySelector<HTMLElement>("[data-hero-cta]");
      const vh = window.innerHeight;
      if (!cta || vh === 0) return;
      const bottom = cta.getBoundingClientRect().bottom;

      // Pixels available between the CTA row and the bottom of the hero, minus a small margin.
      const freePx = Math.max(0, vh - bottom - 16);
      // Convert to world units: the frame spans VISIBLE_HALF * 2 world units over `vh` pixels.
      const freeWorld = (freePx / vh) * VISIBLE_HALF * 2;

      // The node cloud is the widest element: radius 1.7 * scale, and the object must sit wholly
      // inside the free band, so scale <= freeWorld / (2 * 1.7) minus margin. Never grow past the
      // authored scale - on a tall viewport the original composition stands.
      const maxScale = freeWorld / (2 * 1.7 + 0.2);
      objectScale.current = Math.min(OBJECT_SCALE, Math.max(0.14, maxScale));

      // Anchor: the bottom of the CTA row, mapped into world units, then down by the object's
      // own half-extent so it sits *below* the row instead of on it.
      const t = THREE.MathUtils.clamp(bottom / vh, 0, 1);
      const worldY = VISIBLE_HALF - t * VISIBLE_HALF * 2;
      const halfExtent = 1.7 * objectScale.current;
      const minY = -VISIBLE_HALF + halfExtent + 0.04;
      anchorY.current = Math.max(minY, worldY - halfExtent - 0.1);
    };

    let resizeFrame = 0;
    const onResize = () => {
      if (resizeFrame) return;
      resizeFrame = requestAnimationFrame(() => {
        resizeFrame = 0;
        measure();
      });
    };

    const onScroll = () => {
      // Coalesced to one write per animation frame, passive, no React state: a scroll must
      // never re-render the hero island.
      if (frame) return;
      frame = requestAnimationFrame(read);
    };
    read();
    // measure() forces a synchronous layout (getBoundingClientRect) and is the one thing in this
    // effect that can land inside the hydration frame. Deferring it by a frame keeps that read out
    // of the LCP/TBT window; until it runs, the object uses the authored BASE_Y, which is exactly
    // the pre-existing composition. A resize still re-measures immediately after that.
    let measureFrame = requestAnimationFrame(() => {
      measureFrame = 0;
      measure();
    });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(frame);
      cancelAnimationFrame(resizeFrame);
      if (measureFrame) cancelAnimationFrame(measureFrame);
    };
  }, []);

  const geometry = useMemo(
    () => ({
      // Detail 1, not 2: the wireframe reads as a structural cage, and 1 keeps the line count
      // low enough to stay crisp at 1-2 DPR. Detail 2 turned the cage into visual noise.
      shell: new THREE.IcosahedronGeometry(1.15, 1),
      // The visible core is a sprite, not a sphere: an additive sphere still has a hard
      // silhouette, which is what made the first pass read as a teal ball sitting in the cage.
      // A radial-gradient sprite has a real falloff, so it reads as light. The tiny sphere below
      // is just the white-hot pinpoint at its centre.
      hotspot: new THREE.SphereGeometry(0.05, 12, 12),
      nodes: createNodeGeometry(90),
    }),
    [],
  );

  // One 128px radial gradient, generated once. No texture download, no postprocessing pass: this
  // is the entire bloom budget for the scene.
  const glowTexture = useMemo(() => {
    const size = 128;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, "rgba(190, 248, 255, 1)");
    gradient.addColorStop(0.18, "rgba(0, 217, 255, 0.72)");
    gradient.addColorStop(0.45, "rgba(0, 160, 210, 0.22)");
    gradient.addColorStop(1, "rgba(0, 120, 170, 0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, []);

  const materials = useMemo(
    () => ({
      // Wireframe, not a solid mass. A translucent solid shell over the type is what made the
      // first pass read as a dark blob covering the name: a body of surface area behind text has
      // to compete with it. A cage has almost no fill, so the type stays the subject and the
      // geometry reads as structure - the Lusion/Unseen register: drawn, not painted.
      //
      // Opacity is deliberately low. At 0.32 the cage lines crossed the H1 and made the name
      // busy to read; readability wins over the effect. At 0.15 the cage is present but the type
      // is unmistakably the foreground.
      shell: new THREE.MeshBasicMaterial({
        color: 0x5c7f9e,
        wireframe: true,
        transparent: true,
        opacity: 0.15,
        depthWrite: false,
      }),
      // Additive so the glow accumulates over the background instead of painting a disc on it.
      // depthTest off: a light source should not be occluded by its own cage.
      glow: new THREE.SpriteMaterial({
        map: glowTexture,
        color: 0xffffff,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: false,
      }),
      hotspot: new THREE.MeshBasicMaterial({
        color: 0xd9fbff,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      nodes: new THREE.PointsMaterial({
        color: 0x8fa8bd,
        size: 0.018,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      }),
    }),
    [glowTexture],
  );

  useFrame((state, delta) => {
    if (!group.current) return;
    const t = state.clock.elapsedTime;
    // Damped scroll, frame-rate independent. 4.5 is the damping constant: high enough to keep up
    // with a fast flick, low enough that the dissolve trails the page by roughly a frame or two.
    eased.current = THREE.MathUtils.damp(eased.current, scroll.current, 4.5, delta);
    const s = eased.current;

    // Pointer parallax is rotation plus a small translation: rotation alone is a turntable,
    // the offset is what makes the object sit in a volume. Both damped, both cheap.
    group.current.rotation.y = THREE.MathUtils.damp(
      group.current.rotation.y,
      state.pointer.x * (Math.PI / 8) + s * 0.85,
      2.5,
      delta,
    );
    group.current.rotation.x = THREE.MathUtils.damp(
      group.current.rotation.x,
      -state.pointer.y * (Math.PI / 12),
      2.5,
      delta,
    );
    group.current.position.x = THREE.MathUtils.damp(
      group.current.position.x,
      BASE_X + state.pointer.x * 0.06,
      2.5,
      delta,
    );
    group.current.position.y = THREE.MathUtils.damp(
      group.current.position.y,
      anchorY.current - state.pointer.y * 0.06,
      2.5,
      delta,
    );
    // Adaptive scale. Snapped, not damped, on the first frame: the group is authored at
    // OBJECT_SCALE, and easing from that baseline toward a much smaller measured value took long
    // enough that the render loop paused (hero off-screen or idle) before it landed - which is
    // exactly how the object stayed oversized on a 700px-tall viewport. After the first frame a
    // gentle damp handles resizes, where a snap would be visible.
    if (!scaleApplied.current) {
      group.current.scale.setScalar(objectScale.current);
      scaleApplied.current = true;
    } else {
      const s1 = THREE.MathUtils.damp(group.current.scale.x, objectScale.current, 3, delta);
      group.current.scale.setScalar(s1);
    }
    // Scroll settle: the object recedes as the hero leaves, so the scene has its own depth
    // motion against the page rather than moving 1:1 with it.
    group.current.position.z = THREE.MathUtils.damp(
      group.current.position.z,
      -s * 0.9,
      2.5,
      delta,
    );

    // Nodes drift opposite the shell's pointer turn. Elapsed time, not delta accumulation, so
    // the drift is identical at 30 and 144 Hz.
    if (nodes.current) nodes.current.rotation.y = -t * NODE_SPIN;

    // ---- the disperse beat -------------------------------------------------------------------
    // One progress value drives four things, in this order of visibility: cage expands and
    // thins, nodes spread wider than the cage, core flares then dies. Written as multipliers on
    // the authored bases, so s = 0 renders exactly the resting composition.
    if (shell.current) {
      const scale = 1 + (SHELL_SCALE_MAX - 1) * s;
      shell.current.scale.setScalar(scale);
      (shell.current.material as THREE.MeshBasicMaterial).opacity =
        SHELL_OPACITY_BASE * (1 - s * 0.92);
    }

    if (nodes.current) {
      const scale = 1 + (NODE_SCALE_MAX - 1) * s;
      nodes.current.scale.setScalar(scale);
      (nodes.current.material as THREE.PointsMaterial).opacity = NODE_OPACITY_BASE * (1 - s);
    }

    if (glow.current && hotspot.current) {
      // 0..1 breath from elapsed time: frame-rate independent, and it pauses with the loop
      // because it is derived from the clock rather than accumulated per frame.
      const breath = 0.5 + 0.5 * Math.sin(t * BREATH_SPEED);

      // Single hump peaking at FLARE_PEAK, then to zero. Triangle, not sine: a sine hump would
      // still be bright at s = 1, and the core has to be gone by the time the hero is.
      const flare = s < FLARE_PEAK ? s / FLARE_PEAK : 1 - (s - FLARE_PEAK) / (1 - FLARE_PEAK);
      const coreAlpha = Math.max(0, CORE_OPACITY_BASE * (1 - s) + flare * 0.55);

      // Opacity and a few percent of scale are the only knobs: the glow is additive light, so
      // brightness is its alpha, not an emissive intensity.
      (glow.current.material as THREE.SpriteMaterial).opacity =
        (0.55 + breath * 0.35) * (1 - s) + flare * 0.5;
      glow.current.scale.setScalar((1 + breath * 0.08) * (1 + flare * 0.35));
      hotspot.current.scale.setScalar(1 + breath * 0.25 + flare * 0.6);
      (hotspot.current.material as THREE.MeshBasicMaterial).opacity = coreAlpha;
    }
  });

  return (
    <>
      <group
        ref={group}
        position={[BASE_X, BASE_Y, 0]}
        rotation={[0.18, -0.28, 0]}
      >
        <mesh ref={shell} geometry={geometry.shell} material={materials.shell} />
        <sprite ref={glow} material={materials.glow} scale={[1.5, 1.5, 1]} />
        <mesh ref={hotspot} geometry={geometry.hotspot} material={materials.hotspot} />
        <points ref={nodes} geometry={geometry.nodes} material={materials.nodes} />
      </group>
      <ambientLight color="#426a9c" intensity={0.3} />
      <directionalLight position={[2, 3, 2]} color="#00d9ff" intensity={0.4} />
    </>
  );
}

function createNodeGeometry(count: number) {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = 1.4 + Math.random() * 0.3;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  return geometry;
}

// loop=false renders a single frame: the tier for a software GL renderer, and the state
// whenever the hero is scrolled out of view. onError lets the hero drop the canvas on a
// lost context; the gradient behind it is already painted.
export function HeroCanvas({
  loop,
  onError,
}: {
  loop: boolean;
  onError?: () => void;
}) {
  return (
    <Canvas
      // Capped DPR: the hero is decorative, 3x device pixels buy nothing here.
      dpr={[1, 2]}
      frameloop={loop ? "always" : "demand"}
      // Camera pulled back from z=3: at fov 35 that framed a visible height of ~1.9 world units,
      // while the shell alone is 2.4 across, so the icosahedron overflowed the viewport and read
      // as a flat dark polygon behind the type. At z=7 the shell sits at ~55% of the frame height
      // and the node cloud at ~77%: atmosphere behind the text, not a wall in front of it.
      camera={{ position: [0, 0, 7], fov: 35 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      style={{ position: "absolute", inset: 0 }}
      onError={onError}
    >
      <HeroObject />
    </Canvas>
  );
}
