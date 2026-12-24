import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createRosePetalGeometry, getSoftGlowTexture } from './ProceduralGeometries';
import { getBotanicalPetalTextures } from './NaturalTextures';

interface Rose3DProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  withStem?: boolean;
  autoSpin?: boolean;
  spinSpeed?: number;
  colorTone?: 'crimson' | 'rosegold' | 'blush';
}

export function Rose3D({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  withStem = true,
  autoSpin = true,
  spinSpeed = 0.14,
  colorTone = 'crimson',
}: Rose3DProps) {
  const groupRef = useRef<THREE.Group>(null);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const petalTex = useMemo(() => getBotanicalPetalTextures(), []);

  // Natural botanical rose palettes (deep rich organic tones, no neon plastic pink)
  const palette = useMemo(() => {
    if (colorTone === 'rosegold') {
      return { base: '#59202a', mid: '#b86870', tip: '#ebd0c9', core: '#42151d' };
    }
    if (colorTone === 'blush') {
      return { base: '#6e2535', mid: '#c97884', tip: '#f5dede', core: '#521826' };
    }
    return { base: '#300611', mid: '#7d132b', tip: '#ba475d', core: '#1e0309' };
  }, [colorTone]);

  const innerPetalGeom = useMemo(
    () => createRosePetalGeometry(0.54, 0.58, 0.34, palette.base, palette.mid, palette.tip),
    [palette]
  );

  const outerPetalGeom = useMemo(
    () => createRosePetalGeometry(0.78, 0.68, 0.25, palette.base, palette.mid, palette.tip),
    [palette]
  );

  // Natural golden-angle arrangement with slight organic variation per petal
  const petals = useMemo(() => {
    const arr: Array<{
      angle: number;
      tilt: number;
      roll: number;
      radius: number;
      y: number;
      scale: [number, number, number];
      isOuter: boolean;
    }> = [];
    const total = 38;
    const goldenAngle = 2.3999632;

    for (let i = 0; i < total; i++) {
      const t = i / (total - 1);
      const jitter = Math.sin(i * 4.13) * 0.04;
      const angle = i * goldenAngle + jitter;
      const isOuter = i >= 14;
      const tilt = isOuter
        ? 0.42 + Math.pow((t - 0.34) / 0.66, 0.88) * 0.88 + jitter * 0.6
        : 0.06 + (t / 0.34) * 0.32;
      const radius = 0.015 + Math.pow(t, 0.86) * 0.21;
      const y = 0.16 - Math.pow(t, 1.15) * 0.22;
      const wScale = 0.42 + t * 0.86;
      const hScale = 0.6 + t * 0.42;
      arr.push({
        angle,
        tilt,
        roll: Math.cos(i * 3.7) * 0.06,
        radius,
        y,
        scale: [wScale, hScale, 0.92],
        isOuter,
      });
    }
    return arr;
  }, []);

  const stemGeom = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.04, 0),
      new THREE.Vector3(0.05, -0.58, 0.02),
      new THREE.Vector3(-0.04, -1.25, -0.02),
      new THREE.Vector3(0.01, -1.9, 0),
    ]);
    return new THREE.TubeGeometry(curve, 24, 0.04, 12, false);
  }, []);

  const leafGeom = useMemo(
    () => createRosePetalGeometry(0.42, 0.66, 0.09, '#193322', '#2b5237', '#4a7a58'),
    []
  );

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    if (autoSpin) {
      groupRef.current.rotation.y += delta * spinSpeed;
    }
    groupRef.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 0.95) * 0.04;
  });

  return (
    <group ref={groupRef} position={position} rotation={rotation} scale={scale}>
      {/* Subtle warm candlelight back-glow */}
      <sprite position={[0, 0.32, -0.4]} scale={[2.6, 2.6, 1]}>
        <spriteMaterial
          map={glowTex}
          color="#e6b8a2"
          transparent
          opacity={0.18}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>

      {/* Garden Rose Blossom */}
      <group position={[0, 0.18, 0]}>
        <mesh position={[0, 0.24, 0]} scale={[0.82, 1.22, 0.82]}>
          <sphereGeometry args={[0.1, 20, 20]} />
          <meshPhysicalMaterial
            color={palette.core}
            roughness={0.78}
            metalness={0}
            sheen={0.55}
            sheenRoughness={0.65}
            sheenColor={palette.mid}
          />
        </mesh>

        {petals.map((p, idx) => (
          <group key={idx} rotation={[0, p.angle, p.roll]} position={[0, p.y, 0]}>
            <mesh
              geometry={p.isOuter ? outerPetalGeom : innerPetalGeom}
              position={[0, 0, p.radius]}
              rotation={[p.tilt, 0, 0]}
              scale={p.scale}
              castShadow
            >
              {/* Velvety matte organic petal surface (roughness 0.72, no plastic clearcoat) */}
              <meshPhysicalMaterial
                vertexColors
                map={petalTex.map}
                bumpMap={petalTex.bump}
                bumpScale={0.015}
                roughness={0.72}
                metalness={0.0}
                sheen={0.95}
                sheenRoughness={0.55}
                sheenColor="#f5dede"
                emissive={palette.base}
                emissiveIntensity={0.08}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
        ))}

        {/* Botanical Sepal Calyx */}
        {withStem &&
          [0, 1, 2, 3, 4].map((i) => (
            <group key={`sepal-${i}`} rotation={[0, (i / 5) * Math.PI * 2, 0]} position={[0, -0.08, 0]}>
              <mesh geometry={leafGeom} rotation={[1.92, 0, 0]} scale={[0.42, 0.56, 0.5]}>
                <meshPhysicalMaterial
                  vertexColors
                  map={petalTex.map}
                  bumpMap={petalTex.bump}
                  bumpScale={0.015}
                  roughness={0.68}
                  sheen={0.3}
                  side={THREE.DoubleSide}
                />
              </mesh>
            </group>
          ))}
      </group>

      {/* Natural Olive Stem & Veined Leaves */}
      {withStem && (
        <group>
          <mesh geometry={stemGeom}>
            <meshStandardMaterial color="#274732" roughness={0.68} metalness={0.02} />
          </mesh>
          <mesh
            geometry={leafGeom}
            position={[0.04, -0.68, 0.02]}
            rotation={[1.15, 0.25, -0.9]}
            scale={[0.72, 0.9, 0.7]}
          >
            <meshPhysicalMaterial
              vertexColors
              map={petalTex.map}
              bumpMap={petalTex.bump}
              bumpScale={0.018}
              roughness={0.55}
              sheen={0.35}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh
            geometry={leafGeom}
            position={[-0.03, -1.12, -0.02]}
            rotation={[1.15, -0.3, 0.95]}
            scale={[0.68, 0.85, 0.68]}
          >
            <meshPhysicalMaterial
              vertexColors
              map={petalTex.map}
              bumpMap={petalTex.bump}
              bumpScale={0.018}
              roughness={0.55}
              sheen={0.35}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}
