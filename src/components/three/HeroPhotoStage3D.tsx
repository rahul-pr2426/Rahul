import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ViewportAwareCanvas } from './ViewportAwareCanvas';
import { getSoftGlowTexture } from './ProceduralGeometries';

interface HeroEmbers3DProps {
  wishBurstKey: number;
  wished: boolean;
}

function RisingGoldenEmbers({ burstKey, active }: { burstKey: number; active: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const count = 160;

  const data = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    const phases = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 6.5;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 5.2;
      pos[i * 3 + 2] = -0.5 + Math.random() * 2.5;
      speeds[i] = 0.28 + Math.random() * 0.55;
      phases[i] = Math.random() * 10;
    }
    return { pos, speeds, phases };
  }, []);

  const burstTime = useRef(0);
  const lastBurst = useRef(burstKey);
  if (burstKey !== lastBurst.current) {
    lastBurst.current = burstKey;
    burstTime.current = 1;
  }

  useFrame((state, delta) => {
    if (!ref.current) return;
    burstTime.current = Math.max(0, burstTime.current - delta * 0.45);
    const t = state.clock.elapsedTime;
    const attr = ref.current.geometry.getAttribute('position') as THREE.BufferAttribute;
    const speedMult = active ? 1.85 : 1;
    for (let i = 0; i < count; i++) {
      const y = -2.6 + (((t * data.speeds[i] * speedMult + data.phases[i]) % 5.6) + 5.6) % 5.6;
      const x = Math.sin(t * 0.5 + data.phases[i]) * 2.9;
      attr.setXYZ(i, x, y, data.pos[i * 3 + 2]);
    }
    attr.needsUpdate = true;
    const mat = ref.current.material as THREE.PointsMaterial;
    mat.opacity = 0.45 + burstTime.current * 0.5;
    mat.size = active ? 0.24 : 0.17;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[data.pos, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={glowTex}
        color="#ffe6c7"
        size={0.17}
        transparent
        opacity={0.45}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

export function HeroPhotoStage3D({ wishBurstKey, wished }: HeroEmbers3DProps) {
  return (
    <ViewportAwareCanvas cameraPosition={[0, 0, 6.0]} fov={42}>
      <RisingGoldenEmbers burstKey={wishBurstKey} active={wished} />
    </ViewportAwareCanvas>
  );
}
