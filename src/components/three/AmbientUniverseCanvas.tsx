import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getSoftGlowTexture } from './ProceduralGeometries';

function useIsCompactViewport() {
  return typeof window !== 'undefined' && window.innerWidth < 768;
}

function FineAtmosphericDust({ count }: { count: number }) {
  const ref = useRef<THREE.Points>(null);
  const tex = useMemo(() => getSoftGlowTexture(), []);

  const { positions, colors } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const palette = [
      new THREE.Color('#f5f2eb'),
      new THREE.Color('#c8ad85'),
      new THREE.Color('#9e9589'),
    ];
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 32;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 22;
      pos[i * 3 + 2] = -3 - Math.random() * 18;
      const c = palette[i % palette.length];
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    return { positions: pos, colors: col };
  }, [count]);

  useFrame((state, delta) => {
    if (!ref.current) return;
    ref.current.rotation.y += delta * 0.008;
    ref.current.position.y = Math.sin(state.clock.elapsedTime * 0.12) * 0.2;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={tex}
        size={0.11}
        vertexColors
        transparent
        opacity={0.38}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        sizeAttenuation
      />
    </points>
  );
}

function ScrollCameraRig() {
  const target = useRef({ x: 0, y: 0, scroll: 0 });

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      target.current.x = (e.clientX / window.innerWidth - 0.5) * 0.7;
      target.current.y = -(e.clientY / window.innerHeight - 0.5) * 0.4;
    };
    const onScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      target.current.scroll = window.scrollY / maxScroll;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  useFrame(({ camera }) => {
    const scrollOffset = target.current.scroll * -2.6;
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, target.current.x, 0.03);
    camera.position.y = THREE.MathUtils.lerp(
      camera.position.y,
      target.current.y + scrollOffset * 0.24,
      0.03
    );
    camera.position.z = THREE.MathUtils.lerp(
      camera.position.z,
      8 - target.current.scroll * 1.2,
      0.03
    );
    camera.lookAt(0, scrollOffset * 0.08, -4);
  });

  return null;
}

export function AmbientUniverseCanvas() {
  const compact = useIsCompactViewport();

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <Canvas
        dpr={[1, compact ? 1.25 : 1.5]}
        camera={{ position: [0, 0, 8], fov: 46, near: 0.1, far: 80 }}
        gl={{
          antialias: false,
          alpha: true,
          powerPreference: 'high-performance',
        }}
        style={{ background: 'transparent' }}
      >
        <ScrollCameraRig />
        <FineAtmosphericDust count={compact ? 160 : 320} />
      </Canvas>
    </div>
  );
}
