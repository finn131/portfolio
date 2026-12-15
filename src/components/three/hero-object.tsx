"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, invalidate } from "@react-three/fiber";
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
// Nodes drift against the group's pointer turn.
const NODE_SPIN = 0.03;
// Idle spin: the shell keeps turning slowly on its own clock even when the pointer is still.
// An earlier version deliberately did not do this (the note was "an object that rotates on its
// own clock reads as a turntable toy"), but a hero that freezes the moment the visitor stops
// moving reads as a screenshot, not a scene. The rate is the compromise: 0.07 rad/s is a full
// revolution in ~90s - slow enough that it reads as drifting/weightless rather than a spinning
// display, and it is added on top of the pointer turn rather than replacing it, so moving the
// pointer still visibly steers the object.
const IDLE_SPIN = 0.07;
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
  // Horizontal anchor, measured from the name's centre. Kept as a ref for the same reason as
  // anchorY: the measurement writes it, useFrame reads it, and no React state is involved.
  const anchorX = useRef(BASE_X);
  // Object scale also adapts. The cloud is sized from the name's measured width so the object
  // reads as "the size of the name" at every viewport, rather than a constant world size that is
  // oversized on a phone and tiny on a wide monitor.
  const objectScale = useRef(OBJECT_SCALE);
  const scaleApplied = useRef(false);
  // The first measurement moves the object from its authored fallback position to the measured
  // one. Damping that transition would need dozens of frames, and the loop can go idle before it
  // lands - so the first placement snaps. Later resizes ease.
  const placed = useRef(false);
  // Pointer tracked on the hero section itself, not R3F's state.pointer: the canvas sits at
  // z-index -10 behind the h1, so R3F's own pointer events stop firing the moment the cursor
  // crosses onto the name. That is most of the hero. Listening on the section keeps the
  // interaction alive everywhere in the hero, and it is also what makes proximity possible.
  const pointer = useRef({ x: 0, y: 0 });
  // 0..1, damped: how close the pointer is to the object's projected position.
  const proximity = useRef(0);
  // 0..1, decays: click pulse on the core.
  const pulse = useRef(0);
  // Accumulated idle rotation, in radians. Kept separate from the damped pointer turn so the
  // two do not fight: the pointer target is absolute (damp toward a value), the idle spin is
  // incremental (add delta * rate). Mixing them into one target would make the object snap back
  // to the same angle every time the pointer stops.
  const idleSpin = useRef(0);

  useEffect(() => {
    const section = document.getElementById("home");
    if (!section) return;

    const onMove = (e: PointerEvent) => {
      const r = section.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      pointer.current.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      pointer.current.y = ((e.clientY - r.top) / r.height) * 2 - 1;
      // Single-frame tier runs frameloop="demand": without this the pointer move would write the
      // ref but never draw. One invalidate per move keeps the interaction alive on that tier too.
      invalidate();
    };
    const onLeave = () => {
      pointer.current.x = 0;
      pointer.current.y = 0;
      invalidate();
    };
    // Click anywhere in the hero pulses the core, except on actual controls: a visitor clicking
    // "Explore portfolio" is trying to navigate, not to play with the background.
    const onDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("a, button")) return;
      pulse.current = 1;
      invalidate();
    };

    section.addEventListener("pointermove", onMove, { passive: true });
    section.addEventListener("pointerleave", onLeave, { passive: true });
    section.addEventListener("pointerdown", onDown, { passive: true });
    return () => {
      section.removeEventListener("pointermove", onMove);
      section.removeEventListener("pointerleave", onLeave);
      section.removeEventListener("pointerdown", onDown);
    };
  }, []);

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      // Divided by 0.85 viewport. The beat used to finish at 0.7, which left a dead zone: the
      // object had dissolved, but the hero still had 30% of its height left to scroll before the
      // Projects section arrived, so the page went still right after its most kinetic moment.
      // 0.85 keeps the beat running almost to the end of the hero, so the Projects header starts
      // arriving while the cage is still fading - the motion hands over instead of stopping.
      scroll.current = THREE.MathUtils.clamp(
        window.scrollY / (window.innerHeight * 0.85),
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
    // Anchor the object behind the NAME, centred on it, and size it from the name's own width.
    //
    // The earlier version parked it in the empty band under the CTA row. That fixed a readability
    // problem at the time - the shell was a solid translucent mass and covered the type - but it
    // also removed the object from the composition: it read as a diagram under the buttons rather
    // than as presence behind the name. Now that the shell is a thin wireframe, it can sit behind
    // the type without competing with it, which is the actual reference behaviour.
    //
    // Both axes are derived from measured DOM, not fixed world offsets, so it holds at any
    // viewport: the name's centre maps into world space, and the cloud's diameter is matched to
    // the name's width so the object always reads as "the size of the name" rather than a
    // constant that is too big on a phone and too small on a monitor.
    const VISIBLE_HALF = 2.2; // 2 * 7 * tan(17.5deg) / 2 at camera z=7, fov 35
    const measure = () => {
      const name = document.querySelector<HTMLElement>("[data-hero-name]");
      const vh = window.innerHeight;
      const vw = window.innerWidth;
      if (!name || vh === 0 || vw === 0) return;

      const r = name.getBoundingClientRect();
      const aspect = vw / vh;
      const visibleWidth = VISIBLE_HALF * 2 * aspect;

      // Centre of the name, in normalised 0..1 screen space, then into world units.
      const cx = (r.left + r.width / 2) / vw;
      const cy = (r.top + r.height / 2) / vh;
      anchorX.current = -visibleWidth / 2 + cx * visibleWidth;
      anchorY.current = VISIBLE_HALF - cy * VISIBLE_HALF * 2;

      // Cloud diameter (2 * 1.7 * scale) matched to ~88% of the name width: the cage should read as
      // a form the type sits *inside*, so its edges clear the last glyph rather than crossing it.
      // The core is dimmed separately (see useFrame) because a bright emitter behind white type
      // destroys the letterforms even when the cage is thin.
      const nameWidthWorld = (r.width / vw) * visibleWidth;
      const target = (nameWidthWorld * 0.88) / (2 * 1.7);
      objectScale.current = Math.max(0.14, Math.min(2.2, target));

      // Force one frame. Without this the measurement lands after the render loop has already
      // gone idle (frameloop="demand" while off-screen, and "always" only keeps painting while
      // the hero is visible), so the new anchor was written but never drawn: the object stayed at
      // its authored position until the visitor happened to move the pointer or scroll. invalidate()
      // is R3F's own "render one frame now" signal, so it costs exactly one frame.
      invalidate();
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
    // The canvas island hydrates before the hero's server-rendered markup is guaranteed to be
    // queryable, so a single deferred measure() can run against a document that does not have the
    // name yet - which is exactly what happened: anchorY stayed at its authored default forever.
    // Retry a bounded number of frames until the element exists, then stop.
    let attempts = 0;
    const measureWhenReady = () => {
      measureFrame = 0;
      if (document.querySelector("[data-hero-name]")) {
        measure();
        return;
      }
      if (++attempts < 60) {
        measureFrame = requestAnimationFrame(measureWhenReady);
      }
    };
    let measureFrame = requestAnimationFrame(measureWhenReady);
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

    // The hero-section pointer, normalised -1..1. Replaces state.pointer, which goes dead over
    // the h1 because the canvas is behind it.
    const px = pointer.current.x;
    const py = pointer.current.y;

    // Proximity: 1 when the pointer is on the object's projected position, 0 when it is a full
    // half-viewport away. The object's projected position in normalised space is its world
    // position divided by the visible half-extents; since the anchor is derived from the name's
    // centre, this is a cheap approximation rather than a projection matrix multiply.
    const objNx = anchorX.current / (2.2 * (state.viewport.width / state.viewport.height));
    const objNy = anchorY.current / 2.2;
    const dx = px - objNx;
    const dy = py - objNy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    // Falls off over ~0.9 normalised units, so the effect is felt across the hero but is
    // strongest near the cage.
    const targetProximity = Math.max(0, 1 - dist / 0.9);
    proximity.current = THREE.MathUtils.damp(proximity.current, targetProximity, 3.5, delta);
    const near = proximity.current;

    // Pulse decays over roughly a second and a half; a click is a single event, so it is a
    // decaying scalar rather than an animation.
    pulse.current = THREE.MathUtils.damp(pulse.current, 0, 2.6, delta);
    const hit = pulse.current;

    // Pointer parallax is rotation plus a small translation: rotation alone is a turntable,
    // the offset is what makes the object sit in a volume. Both damped, both cheap.
    // Proximity widens the range slightly, so moving toward the object feels like it is turning
    // toward the visitor rather than just following the pointer 1:1.
    const reach = 1 + near * 0.35;

    // Idle spin accumulates independently of the pointer. The damped pointer turn is an absolute
    // target, so it would otherwise pull the object back to the same angle the moment the pointer
    // stops; this offset keeps it turning. It is added to the pointer term, so both still steer
    // the same axis and the pointer remains in charge when it moves.
    idleSpin.current += delta * IDLE_SPIN;
    group.current.rotation.y = THREE.MathUtils.damp(
      group.current.rotation.y,
      px * (Math.PI / 8) * reach + s * 0.85 + idleSpin.current,
      2.5,
      delta,
    );
    group.current.rotation.x = THREE.MathUtils.damp(
      group.current.rotation.x,
      -py * (Math.PI / 12) * reach,
      2.5,
      delta,
    );
    if (placed.current) {
      group.current.position.x = THREE.MathUtils.damp(
        group.current.position.x,
        anchorX.current + px * 0.06 * reach,
        2.5,
        delta,
      );
    }
    if (!placed.current) {
      group.current.position.x = anchorX.current;
      group.current.position.y = anchorY.current;
      placed.current = true;
    } else {
      group.current.position.y = THREE.MathUtils.damp(
        group.current.position.y,
        anchorY.current - py * 0.06 * reach,
        2.5,
        delta,
      );
    }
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

    // ---- interaction: proximity + click pulse -------------------------------------------------
    // Proximity widens the cage a little and brightens its lines as the pointer approaches, so
    // the object visibly turns toward the visitor. Pulse is a click: the core spikes and the cage
    // snaps outward, then both settle back. Both are multipliers on the same authored bases as
    // the scroll beat, so at rest (near = 0, hit = 0, s = 0) the frame is unchanged.
    const cageScale = 1 + (SHELL_SCALE_MAX - 1) * s + near * 0.06 + hit * 0.1;
    const cageOpacity =
      SHELL_OPACITY_BASE * (1 - s * 0.92) * (1 + near * 0.9 + hit * 1.6);
    const nodeScale = 1 + (NODE_SCALE_MAX - 1) * s + near * 0.04 + hit * 0.08;

    // ---- the disperse beat -------------------------------------------------------------------
    // One progress value drives four things, in this order of visibility: cage expands and
    // thins, nodes spread wider than the cage, core flares then dies. Written as multipliers on
    // the authored bases, so s = 0 renders exactly the resting composition.
    if (shell.current) {
      shell.current.scale.setScalar(cageScale);
      (shell.current.material as THREE.MeshBasicMaterial).opacity = cageOpacity;
    }

    if (nodes.current) {
      nodes.current.scale.setScalar(nodeScale);
      (nodes.current.material as THREE.PointsMaterial).opacity =
        NODE_OPACITY_BASE * (1 - s) * (1 + near * 0.7 + hit * 1.2);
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
      //
      // The core sits directly behind the name now, and a bright emitter behind white glyphs eats
      // their edges - the additive blend lifts the pixels around the letterforms until the type
      // reads as damaged. So the resting brightness is roughly a third of what it was when the
      // object lived in empty space below the CTAs. It is still the light source for the scene; it
      // is just no longer competing with the one thing on the page that must stay legible.
      // Proximity brightens the core a little; a click spikes it hard and expands the halo, so the
      // pulse reads as the system answering rather than as a separate effect layered on top.
      // The multiplier stays bounded so the resting brightness behind the name is still the
      // low value that keeps the glyphs crisp.
      const lift = 1 + near * 0.55 + hit * 2.2;
      (glow.current.material as THREE.SpriteMaterial).opacity =
        ((0.2 + breath * 0.14) * (1 - s) + flare * 0.5) * lift;
      glow.current.scale.setScalar(
        (1 + breath * 0.08) * (1 + flare * 0.35) * (1 + near * 0.12 + hit * 0.55),
      );
      hotspot.current.scale.setScalar(1 + breath * 0.25 + flare * 0.6 + hit * 0.9);
      (hotspot.current.material as THREE.MeshBasicMaterial).opacity = coreAlpha * 0.45 * lift;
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
