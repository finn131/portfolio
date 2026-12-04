"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

// Hero object: graphite shell, cyan core, silver node network (PRD 5.1 / 10.1).
// Built from primitives only; no authored asset, so nothing blocks the D4 15:00 cut.
// Pointer-driven rotation, damped, in the same limited range OrbitControls was clamped
// to. No drei dependency, so the hero chunk stays smaller.
// One frame is rendered with the object already turned, so a single-frame tier is not an
// axis-aligned silhouette.
function HeroObject() {
  const group = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (!group.current) return;
    group.current.rotation.y = THREE.MathUtils.damp(
      group.current.rotation.y,
      state.pointer.x * (Math.PI / 8),
      2.5,
      delta,
    );
    group.current.rotation.x = THREE.MathUtils.damp(
      group.current.rotation.x,
      -state.pointer.y * (Math.PI / 12),
      2.5,
      delta,
    );
  });

  const geometry = useMemo(
    () => ({
      shell: new THREE.IcosahedronGeometry(1.2, 2),
      core: new THREE.SphereGeometry(0.35, 24, 24),
      nodes: createNodeGeometry(80),
    }),
    [],
  );

  const materials = useMemo(
    () => ({
      shell: new THREE.MeshStandardMaterial({
        color: 0x12161c,
        metalness: 0.6,
        roughness: 0.4,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      }),
      core: new THREE.MeshBasicMaterial({
        color: 0x00d9ff,
        transparent: true,
        opacity: 0.7,
      }),
      nodes: new THREE.PointsMaterial({
        color: 0xc4cdd6,
        size: 0.02,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.8,
      }),
    }),
    [],
  );

  return (
    <>
      <group ref={group} rotation={[0.18, -0.28, 0]}>
        <mesh geometry={geometry.shell} material={materials.shell} />
        <mesh geometry={geometry.core} material={materials.core} />
        <points geometry={geometry.nodes} material={materials.nodes} />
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
      camera={{ position: [0, 0, 3], fov: 35 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      style={{ position: "absolute", inset: 0 }}
      onError={onError}
    >
      <HeroObject />
    </Canvas>
  );
}
