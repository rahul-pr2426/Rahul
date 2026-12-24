import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ViewportAwareCanvas } from './ViewportAwareCanvas';
import { getSoftGlowTexture } from './ProceduralGeometries';

interface HeartConstellation3DProps {
  pulseKey: number;
  onHeartClick: () => void;
}

function ConstellationHeartPoints({ pulseKey, onHeartClick }: HeartConstellation3DProps) {
  const pointsRef = useRef<THREE.Points>(null);
  const hitMeshRef = useRef<THREE.Mesh>(null);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const [hovered, setHovered] = useState(false);
  const lastPulse = useRef(0);
  const ripple = useRef(0);

  const count = 2200;
  const { basePositions, currentPositions, colors, randomDirs } = useMemo(() => {
    const base = new Float32Array(count * 3);
    const curr = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const dirs = new Float32Array(count * 3);

    const palette = [
      new THREE.Color('#fff5ed'),
      new THREE.Color('#e8c5b0'),
      new THREE.Color('#dca0aa'),
      new THREE.Color('#f4d2c4'),
    ];

    let filled = 0;
    let attempts = 0;
    // Rejection-sample inside a 3D volumetric mathematical heart surface
    while (filled < count && attempts < 80000) {
      attempts++;
      const x = (Math.random() - 0.5) * 3.0;
      const y = (Math.random() - 0.5) * 2.8;
      const z = (Math.random() - 0.5) * 1.6;

      // Smooth 3D heart implicit equation: (x^2 + 9/4*z^2 + y^2 - 1)^3 - x^2*y^3 - 9/80*z^2*y^3 <= 0
      const nx = x * 0.9;
      const ny = y * 0.95 + 0.08;
      const nz = z * 1.0;
      const a = nx * nx + (9 / 4) * nz * nz + ny * ny - 1;
      const val = a * a * a - nx * nx * Math.pow(ny, 3) - (9 / 80) * nz * nz * Math.pow(ny, 3);

      // Bias density gently toward the glowing shell for crisp silhouette definition
      if (val <= 0 && (val > -0.18 || Math.random() < 0.28)) {
        const px = x * 1.25;
        const py = y * 1.25;
        const pz = z * 1.15;
        base[filled * 3] = px;
        base[filled * 3 + 1] = py;
        base[filled * 3 + 2] = pz;
        curr[filled * 3] = px;
        curr[filled * 3 + 1] = py;
        curr[filled * 3 + 2] = pz;

        const len = Math.hypot(px, py, pz) || 1;
        dirs[filled * 3] = px / len;
        dirs[filled * 3 + 1] = py / len;
        dirs[filled * 3 + 2] = pz / len;

        const c = palette[filled % palette.length];
        col[filled * 3] = c.r;
        col[filled * 3 + 1] = c.g;
        col[filled * 3 + 2] = c.b;
        filled++;
      }
    }
    return { basePositions: base, currentPositions: curr, colors: col, randomDirs: dirs };
  }, []);

  if (pulseKey !== lastPulse.current) {
    lastPulse.current = pulseKey;
    ripple.current = 1;
  }

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    ripple.current = THREE.MathUtils.lerp(ripple.current, 0, delta * 2.8);

    if (pointsRef.current) {
      const attr = pointsRef.current.geometry.getAttribute('position') as THREE.BufferAttribute;
      const heartbeat = 1 + Math.pow(Math.max(0, Math.sin(t * 2.2)), 8) * 0.045;
      const hoverScale = hovered ? 1.05 : 1;

      for (let i = 0; i < count; i++) {
        const bx = basePositions[i * 3];
        const by = basePositions[i * 3 + 1];
        const bz = basePositions[i * 3 + 2];
        const drift = Math.sin(t * 1.3 + i * 0.15) * 0.025;
        const burst = ripple.current * 0.36;

        attr.setXYZ(
          i,
          bx * heartbeat * hoverScale + randomDirs[i * 3] * (burst + drift),
          by * heartbeat * hoverScale + randomDirs[i * 3 + 1] * (burst + drift),
          bz * heartbeat * hoverScale + randomDirs[i * 3 + 2] * (burst + drift)
        );
      }
      attr.needsUpdate = true;

      pointsRef.current.rotation.y =
        Math.sin(t * 0.42) * 0.35 + (hovered ? state.pointer.x * 0.25 : 0);
      pointsRef.current.rotation.x = hovered ? -state.pointer.y * 0.15 : 0;
    }

    if (hitMeshRef.current && pointsRef.current) {
      hitMeshRef.current.rotation.copy(pointsRef.current.rotation);
    }
  });

  return (
    <group>
      {/* Invisible hit sphere for effortless clicking */}
      <mesh
        ref={hitMeshRef}
        onClick={(e) => {
          e.stopPropagation();
          onHeartClick();
        }}
        onPointerOver={() => {
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <sphereGeometry args={[1.65, 16, 16]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[currentPositions, 3]} />
          <bufferAttribute attach="attributes-color" args={[colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={glowTex}
          size={hovered ? 0.115 : 0.1}
          vertexColors
          transparent
          opacity={0.92}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Soft warm core nebula behind the constellation */}
      <sprite position={[0, 0, -0.8]} scale={[4.8, 4.8, 1]}>
        <spriteMaterial
          map={glowTex}
          color="#d99b9b"
          transparent
          opacity={0.22}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>
    </group>
  );
}

export function HeartConstellation3D({ pulseKey, onHeartClick }: HeartConstellation3DProps) {
  return (
    <ViewportAwareCanvas cameraPosition={[0, 0.1, 4.9]} fov={42}>
      <ConstellationHeartPoints pulseKey={pulseKey} onHeartClick={onHeartClick} />
    </ViewportAwareCanvas>
  );
}
