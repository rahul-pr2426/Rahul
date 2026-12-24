import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ViewportAwareCanvas } from './ViewportAwareCanvas';
import { getSoftGlowTexture } from './ProceduralGeometries';

function FireworksParticles({ trigger }: { trigger: number }) {
  const pointsRef = useRef<THREE.Points>(null);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const count = 340;
  const lastTrigger = useRef(-1);
  const elapsed = useRef(0);

  const data = useMemo(() => {
    const velocities = new Float32Array(count * 3);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [
      new THREE.Color('#fff5eb'),
      new THREE.Color('#e8c5b0'),
      new THREE.Color('#d99b9b'),
      new THREE.Color('#f7dcb9'),
    ];
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 2.0 + Math.random() * 4.8;
      velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
      velocities[i * 3 + 1] = Math.abs(Math.cos(phi)) * speed * 1.1 + 0.9;
      velocities[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;

      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    return { velocities, positions, colors };
  }, []);

  if (trigger !== lastTrigger.current) {
    lastTrigger.current = trigger;
    elapsed.current = 0;
  }

  useFrame((_, delta) => {
    if (!pointsRef.current) return;
    elapsed.current += delta;
    const t = elapsed.current;
    const attr = pointsRef.current.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      const vx = data.velocities[i * 3];
      const vy = data.velocities[i * 3 + 1];
      const vz = data.velocities[i * 3 + 2];
      const drag = 1 - Math.exp(-t * 1.25);
      attr.setXYZ(
        i,
        vx * drag * 0.95,
        vy * drag * 0.85 - 0.5 * 1.45 * t * t * 0.3,
        vz * drag * 0.95
      );
    }
    attr.needsUpdate = true;
    const mat = pointsRef.current.material as THREE.PointsMaterial;
    mat.opacity = Math.max(0, 1 - Math.max(0, t - 1.5) * 0.35);
  });

  return (
    <points ref={pointsRef} position={[0, -0.3, 0]}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[data.positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[data.colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={glowTex}
        size={0.22}
        vertexColors
        transparent
        opacity={1}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

export function FireworksSky3D({ trigger }: { trigger: number }) {
  return (
    <ViewportAwareCanvas alwaysRender cameraPosition={[0, 0.2, 5.4]} fov={45}>
      <FireworksParticles trigger={trigger} />
    </ViewportAwareCanvas>
  );
}
