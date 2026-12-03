"use client";

import { useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Suspense, useRef } from "react";
import * as THREE from "three";

// Hero object: abstract fused-geometry shell + inner core + node network.
// Materials: graphite shell (metalness), cyan emissive core, silver nodes.
// PRD 5.1 / 10.1: 15:00 D4 hard cut to static render if not acceptable.
function HeroObject() {
  const groupRef = useRef<THREE.Group>(null);

  const materials = useMemo(() => {
    const shell = new THREE.MeshStandardMaterial({
      color: 0x12161c,
      metalness: 0.6,
      roughness: 0.4,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    const core = new THREE.MeshBasicMaterial({
      color: 0x00d9ff,
      transparent: true,
      opacity: 0.7,
    });
    const nodes = new THREE.PointsMaterial({
      color: 0xc4cdd6,
      size: 0.02,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.8,
    });
    return { shell, core, nodes };
  }, []);

  return (
    <group ref={groupRef}>
      <mesh geometry={new THREE.IcosahedronGeometry(1.2, 8)} material={materials.shell} />
      <mesh geometry={new THREE.SphereGeometry(0.35, 16, 16)} material={materials.core} />
      <points geometry={createNodeGeometry(80)} material={materials.nodes} />
      <OrbitControls
        enablePan={false}
        enableZoom={false}
        enableRotate={true}
        minAzimuthAngle={-Math.PI / 8}
        maxAzimuthAngle={Math.PI / 8}
        minPolarAngle={Math.PI / 3}
        maxPolarAngle={2 * Math.PI / 3}
      />
    </group>
  );
}

function createNodeGeometry(count: number) {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = 1.4 + Math.random() * 0.3;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);
  }
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  return geometry;
}

// Canvas wrapper with onLoad/onError callbacks for fallback logic.
export function HeroCanvas({ onLoad, onError }: { onLoad?: () => void; onError?: () => void }) {
  const [errored, setErrored] = useState(false);

  return (
    <Suspense fallback={null}>
      <Canvas
        camera={{ position: [0, 0, 3], fov: 35 }}
        gl={{ antialias: true, alpha: true, preserveDrawingBuffer: false }}
        style={{ position: "absolute", inset: 0 }}
        onCreated={({ gl }) => {
          gl.setAnimationLoop(() => {});
          onLoad?.();
        }}
        onError={(error) => {
          setErrored(true);
          onError?.();
        }}
      >
        <ambientLight color="#426a9c" intensity={0.3} />
        <directionalLight position={[2, 3, 2]} color="#00d9ff" intensity={0.4} />
        <HeroObject />
      </Canvas>
    </Suspense>
  );
}
