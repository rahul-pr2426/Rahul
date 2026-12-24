import { ReactNode, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';

interface ViewportAwareCanvasProps {
  children: ReactNode;
  className?: string;
  cameraPosition?: [number, number, number];
  fov?: number;
  alwaysRender?: boolean;
}

/**
 * Wraps React Three Fiber's <Canvas> with two IntersectionObservers:
 * 1. Near-viewport mount window (1200px margin) so mobile devices never exceed WebGL context limits.
 * 2. Active-viewport frameloop pause (250px margin) so off-screen scenes consume zero GPU frames.
 */
export function ViewportAwareCanvas({
  children,
  className = '',
  cameraPosition = [0, 0, 6],
  fov = 42,
  alwaysRender = false,
}: ViewportAwareCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [nearViewport, setNearViewport] = useState(alwaysRender);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    if (alwaysRender) {
      setNearViewport(true);
      setInView(true);
      return;
    }
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setNearViewport(true);
      setInView(true);
      return;
    }

    const mountObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setNearViewport(entry.isIntersecting);
        }
      },
      { rootMargin: '1200px 0px' }
    );

    const frameObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setInView(entry.isIntersecting);
        }
      },
      { rootMargin: '250px 0px' }
    );

    mountObserver.observe(el);
    frameObserver.observe(el);

    return () => {
      mountObserver.disconnect();
      frameObserver.disconnect();
    };
  }, [alwaysRender]);

  return (
    <div ref={containerRef} className={`relative w-full h-full ${className}`}>
      {nearViewport && (
        <Canvas
          frameloop={inView ? 'always' : 'never'}
          dpr={[1, 1.75]}
          camera={{ position: cameraPosition, fov, near: 0.1, far: 100 }}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.15,
          }}
          style={{ background: 'transparent' }}
        >
          {children}
        </Canvas>
      )}
    </div>
  );
}
