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

function HeroObject() {
  const group = useRef<THREE.Group>(null);
  const glow = useRef<THREE.Sprite>(null);
  const hotspot = useRef<THREE.Mesh>(null);
  const nodes = useRef<THREE.Points>(null);
  // Scroll progress lives in a ref: the listener writes, useFrame reads. Reading
  // documentElement.scrollTop inside the frame loop would force a layout flush on every
  // rendered frame, which is the one cost this choreography cannot afford.
  const scroll = useRef(0);

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      scroll.current = THREE.MathUtils.clamp(window.scrollY / window.innerHeight, 0, 1);
    };
    const onScroll = () => {
      // Coalesced to one write per animation frame, passive, no React state: a scroll must
      // never re-render the hero island.
      if (frame) return;
      frame = requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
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
    const s = scroll.current;

    // Pointer parallax is rotation plus a small translation: rotation alone is a turntable,
    // the offset is what makes the object sit in a volume. Both damped, both cheap.
    group.current.rotation.y = THREE.MathUtils.damp(
      group.current.rotation.y,
      state.pointer.x * (Math.PI / 8) + s * 0.3,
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
      BASE_Y - state.pointer.y * 0.06,
      2.5,
      delta,
    );
    // Scroll settle: the object recedes and turns a touch further as the hero leaves, so the
    // scene has its own depth motion against the page rather than moving 1:1 with it.
    group.current.position.z = THREE.MathUtils.damp(
      group.current.position.z,
      -s * 0.25,
      2.5,
      delta,
    );

    // Nodes drift opposite the shell's pointer turn. Elapsed time, not delta accumulation, so
    // the drift is identical at 30 and 144 Hz.
    if (nodes.current) nodes.current.rotation.y = -t * NODE_SPIN;

    if (glow.current && hotspot.current) {
      // 0..1 breath from elapsed time: frame-rate independent, and it pauses with the loop
      // because it is derived from the clock rather than accumulated per frame.
      const breath = 0.5 + 0.5 * Math.sin(t * BREATH_SPEED);
      // Opacity and a few percent of scale are the only knobs: the glow is additive light, so
      // brightness is its alpha, not an emissive intensity.
      (glow.current.material as THREE.SpriteMaterial).opacity = 0.55 + breath * 0.35;
      glow.current.scale.setScalar(1 + breath * 0.08);
      hotspot.current.scale.setScalar(1 + breath * 0.25);
    }
  });

  return (
    <>
      <group
        ref={group}
        position={[BASE_X, BASE_Y, 0]}
        scale={OBJECT_SCALE}
        rotation={[0.18, -0.28, 0]}
      >
        <mesh geometry={geometry.shell} material={materials.shell} />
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
