import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ViewportAwareCanvas } from './ViewportAwareCanvas';
import { getSoftGlowTexture } from './ProceduralGeometries';

function SubtleGoldMotes() {
  const ref = useRef<THREE.Points>(null);
  const tex = useMemo(() => getSoftGlowTexture(), []);
  const count = 180;

  const { pos, colors } = useMemo(() => {
    const p = new Float32Array(count * 3);
    const c = new Float32Array(count * 3);
    const palette = [new THREE.Color('#f5f2eb'), new THREE.Color('#c8ad85')];
    for (let i = 0; i < count; i++) {
      p[i * 3] = (Math.random() - 0.5) * 14;
      p[i * 3 + 1] = (Math.random() - 0.5) * 8;
      p[i * 3 + 2] = (Math.random() - 0.5) * 6 - 1;
      const col = palette[i % palette.length];
      c[i * 3] = col.r;
      c[i * 3 + 1] = col.g;
      c[i * 3 + 2] = col.b;
    }
    return { pos: p, colors: c };
  }, []);

  useFrame((state, delta) => {
    if (!ref.current) return;
    ref.current.rotation.y += delta * 0.015;
    ref.current.position.y = Math.sin(state.clock.elapsedTime * 0.35) * 0.14;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[pos, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={tex}
        size={0.14}
        vertexColors
        transparent
        opacity={0.45}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

function WelcomeCameraSwoop({ entering }: { entering: boolean }) {
  useFrame(({ camera, pointer }, delta) => {
    const targetZ = entering ? 2.6 : 7.4;
    const targetX = entering ? 0 : pointer.x * 0.3;
    const targetY = entering ? 0.15 : pointer.y * 0.18;
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, delta * (entering ? 3.2 : 2.0));
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetX, delta * 2.5);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetY, delta * 2.5);
    camera.lookAt(0, 0, 0);
  });
  return null;
}

export function WelcomeScene3D({ entering }: { entering: boolean }) {
  return (
    <ViewportAwareCanvas alwaysRender cameraPosition={[0, 0, 7.4]} fov={42}>
      <WelcomeCameraSwoop entering={entering} />
      <SubtleGoldMotes />
    </ViewportAwareCanvas>
  );
}
