import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ViewportAwareCanvas } from './ViewportAwareCanvas';
import { getSoftGlowTexture } from './ProceduralGeometries';

interface GenerativeArt3DProps {
  pulseKey: number;
  onInteract: () => void;
}

/**
 * Architectural 3D generative wave sculpture (champagne gold & warm ivory particles)
 * reacting smoothly to cursor hover and click pulses.
 */
function KineticWaveSculpture({ pulseKey, onInteract }: GenerativeArt3DProps) {
  const pointsRef = useRef<THREE.Points>(null);
  const hitMeshRef = useRef<THREE.Mesh>(null);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const [hovered, setHovered] = useState(false);
  const lastPulse = useRef(0);
  const waveAmp = useRef(0);

  const count = 2400;
  const { basePositions, currentPositions, colors } = useMemo(() => {
    const base = new Float32Array(count * 3);
    const curr = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);

    const cIvory = new THREE.Color('#f5f2eb');
    const cGold = new THREE.Color('#c8ad85');
    const tmp = new THREE.Color();

    // Parametric twisted Möbius / ribbon torus distribution
    for (let i = 0; i < count; i++) {
      const u = (i / count) * Math.PI * 2 * 3;
      const v = ((i * 1.6180339) % 1) * Math.PI * 2;
      const R = 1.45;
      const r = 0.48 + 0.14 * Math.sin(u * 2);

      const x = (R + r * Math.cos(v)) * Math.cos(u * 0.5);
      const y = r * Math.sin(v) * 1.15 + Math.sin(u) * 0.32;
      const z = (R + r * Math.cos(v)) * Math.sin(u * 0.5);

      base[i * 3] = x;
      base[i * 3 + 1] = y;
      base[i * 3 + 2] = z;
      curr[i * 3] = x;
      curr[i * 3 + 1] = y;
      curr[i * 3 + 2] = z;

      tmp.lerpColors(cGold, cIvory, (Math.sin(v) + 1) * 0.5);
      col[i * 3] = tmp.r;
      col[i * 3 + 1] = tmp.g;
      col[i * 3 + 2] = tmp.b;
    }

    return { basePositions: base, currentPositions: curr, colors: col };
  }, []);

  if (pulseKey !== lastPulse.current) {
    lastPulse.current = pulseKey;
    waveAmp.current = 1;
  }

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    waveAmp.current = THREE.MathUtils.lerp(waveAmp.current, 0, delta * 2.5);

    if (pointsRef.current) {
      const attr = pointsRef.current.geometry.getAttribute('position') as THREE.BufferAttribute;
      const hoverScale = hovered ? 1.04 : 1;

      for (let i = 0; i < count; i++) {
        const bx = basePositions[i * 3];
        const by = basePositions[i * 3 + 1];
        const bz = basePositions[i * 3 + 2];
        const ripple = Math.sin(t * 1.8 + bx * 2.2 + by * 2.0) * (0.04 + waveAmp.current * 0.16);
        attr.setXYZ(
          i,
          bx * hoverScale + ripple,
          by * hoverScale + Math.cos(t * 1.4 + bz * 2.0) * (0.03 + waveAmp.current * 0.12),
          bz * hoverScale + ripple * 0.6
        );
      }
      attr.needsUpdate = true;
      pointsRef.current.rotation.y = t * 0.16 + (hovered ? state.pointer.x * 0.28 : 0);
      pointsRef.current.rotation.x = 0.32 + Math.sin(t * 0.3) * 0.08 + (hovered ? -state.pointer.y * 0.15 : 0);
    }

    if (hitMeshRef.current && pointsRef.current) {
      hitMeshRef.current.rotation.copy(pointsRef.current.rotation);
    }
  });

  return (
    <group>
      <mesh
        ref={hitMeshRef}
        onClick={(e) => {
          e.stopPropagation();
          onInteract();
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
        <sphereGeometry args={[1.95, 16, 16]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[currentPositions, 3]} />
          <bufferAttribute attach="attributes-color" args={[colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={glowTex}
          size={hovered ? 0.085 : 0.075}
          vertexColors
          transparent
          opacity={0.9}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}

export function GenerativeArt3D({ pulseKey, onInteract }: GenerativeArt3DProps) {
  return (
    <ViewportAwareCanvas cameraPosition={[0, 0.1, 5.1]} fov={42}>
      <KineticWaveSculpture pulseKey={pulseKey} onInteract={onInteract} />
    </ViewportAwareCanvas>
  );
}
