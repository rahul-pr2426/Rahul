import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { ViewportAwareCanvas } from './ViewportAwareCanvas';
import { StudioEnvironment } from './StudioEnvironment';
import { createSculptedHeartGeometry, getSoftGlowTexture } from './ProceduralGeometries';
import { getButtercreamTextures } from './NaturalTextures';

interface BirthdayCake3DProps {
  candlesLit: boolean;
  onToggleCandles: () => void;
}

function Candle({
  position,
  lit,
  seed,
  onClick,
}: {
  position: [number, number, number];
  lit: boolean;
  seed: number;
  onClick: () => void;
}) {
  const flameRef = useRef<THREE.Mesh>(null);
  const haloRef = useRef<THREE.Sprite>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const smokeRef = useRef<THREE.Group>(null);
  const glowTexture = useMemo(() => getSoftGlowTexture(), []);

  useFrame((state) => {
    const t = state.clock.elapsedTime + seed * 1.7;
    if (lit) {
      const flicker = 1 + Math.sin(t * 12) * 0.06 + Math.cos(t * 19) * 0.05;
      if (flameRef.current) {
        flameRef.current.scale.set(0.9, 1.15 * flicker, 0.9);
        flameRef.current.rotation.z = Math.sin(t * 6) * 0.07;
      }
      if (haloRef.current) {
        haloRef.current.scale.setScalar(0.48 * flicker);
      }
      if (lightRef.current) {
        lightRef.current.intensity = 1.2 * flicker;
      }
    } else if (smokeRef.current) {
      smokeRef.current.children.forEach((child, idx) => {
        const phase = ((t * 0.5 + idx * 0.35) % 1.4) / 1.4;
        child.position.y = phase * 0.6;
        child.position.x = Math.sin(t * 2 + idx) * 0.05 * phase;
        child.scale.setScalar(0.45 + phase * 1.2);
      });
    }
  });

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Natural beeswax candle body */}
      <mesh position={[0, 0.24, 0]} castShadow>
        <cylinderGeometry args={[0.042, 0.045, 0.48, 16]} />
        <meshPhysicalMaterial
          color="#f5ead6"
          roughness={0.55}
          metalness={0}
          sheen={0.3}
        />
      </mesh>
      <mesh position={[0, 0.04, 0]}>
        <torusGeometry args={[0.045, 0.01, 8, 20]} />
        <meshStandardMaterial color="#d4af7a" metalness={0.8} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.006, 0.006, 0.05, 8]} />
        <meshStandardMaterial color="#2c1d18" />
      </mesh>

      {lit ? (
        <group position={[0, 0.56, 0]}>
          <mesh ref={flameRef}>
            <coneGeometry args={[0.03, 0.12, 14]} />
            <meshBasicMaterial color="#ffe5a3" toneMapped={false} />
          </mesh>
          <mesh position={[0, -0.02, 0]}>
            <sphereGeometry args={[0.024, 12, 12]} />
            <meshBasicMaterial color="#f59e0b" toneMapped={false} />
          </mesh>
          <sprite ref={haloRef} scale={[0.48, 0.48, 0.48]}>
            <spriteMaterial
              map={glowTexture}
              color="#ffd699"
              transparent
              opacity={0.62}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </sprite>
          <pointLight ref={lightRef} color="#ffca80" intensity={1.2} distance={3.5} decay={2} />
        </group>
      ) : (
        <group ref={smokeRef} position={[0, 0.54, 0]}>
          {[0, 1, 2].map((s) => (
            <sprite key={s} scale={[0.14, 0.14, 0.14]}>
              <spriteMaterial
                map={glowTexture}
                color="#e5dcd6"
                transparent
                opacity={0.22}
                depthWrite={false}
              />
            </sprite>
          ))}
        </group>
      )}
    </group>
  );
}

function FloatingBalloon({
  position,
  color,
  seed,
}: {
  position: [number, number, number];
  color: string;
  seed: number;
}) {
  const ref = useRef<THREE.Group>(null);
  const stringGeom = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.45, 0),
      new THREE.Vector3(0.05, -0.95, 0.02),
      new THREE.Vector3(-0.04, -1.45, -0.02),
      new THREE.Vector3(0.02, -1.95, 0),
    ]);
    return new THREE.TubeGeometry(curve, 16, 0.007, 6, false);
  }, []);

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime + seed * 2.1;
    ref.current.position.y = position[1] + Math.sin(t * 0.85) * 0.18;
    ref.current.position.x = position[0] + Math.cos(t * 0.55) * 0.07;
    ref.current.rotation.z = Math.sin(t * 0.6) * 0.06;
  });

  return (
    <group ref={ref} position={position}>
      <mesh scale={[1, 1.2, 1]} castShadow>
        <sphereGeometry args={[0.34, 28, 28]} />
        <meshPhysicalMaterial
          color={color}
          metalness={0.35}
          roughness={0.24}
          clearcoat={0.7}
          clearcoatRoughness={0.18}
          transparent
          opacity={0.9}
        />
      </mesh>
      <mesh position={[0, -0.42, 0]}>
        <coneGeometry args={[0.04, 0.07, 12]} />
        <meshStandardMaterial color={color} roughness={0.35} />
      </mesh>
      <mesh geometry={stringGeom}>
        <meshStandardMaterial color="#d9b89c" metalness={0.6} roughness={0.4} transparent opacity={0.55} />
      </mesh>
    </group>
  );
}

function CakeAssembly({ candlesLit, onToggleCandles }: BirthdayCake3DProps) {
  const cakeGroup = useRef<THREE.Group>(null);
  const topperRef = useRef<THREE.Mesh>(null);
  const heartGeom = useMemo(() => createSculptedHeartGeometry(0.2), []);
  const buttercream = useMemo(() => getButtercreamTextures(), []);

  const pedestalGeom = useMemo(() => {
    const pts = [
      new THREE.Vector2(0, -1.65),
      new THREE.Vector2(0.95, -1.65),
      new THREE.Vector2(0.88, -1.55),
      new THREE.Vector2(0.28, -1.45),
      new THREE.Vector2(0.18, -1.05),
      new THREE.Vector2(0.26, -0.78),
      new THREE.Vector2(1.75, -0.72),
      new THREE.Vector2(1.8, -0.64),
      new THREE.Vector2(0, -0.64),
    ];
    return new THREE.LatheGeometry(pts, 48);
  }, []);

  const pearlRing = (radius: number, y: number, count: number) =>
    Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2;
      return [Math.cos(a) * radius, y, Math.sin(a) * radius] as [number, number, number];
    });

  const bottomPearls = useMemo(() => pearlRing(1.42, -0.6, 28), []);
  const middlePearls = useMemo(() => pearlRing(1.06, 0.08, 22), []);
  const topPearls = useMemo(() => pearlRing(0.72, 0.64, 16), []);

  const candlePositions = useMemo(
    () =>
      [0, 1, 2, 3, 4].map((i) => {
        const angle = (i / 5) * Math.PI * 2 - Math.PI / 2;
        return [Math.cos(angle) * 0.42, 1.05, Math.sin(angle) * 0.42] as [number, number, number];
      }),
    []
  );

  useFrame((state, delta) => {
    if (cakeGroup.current) {
      cakeGroup.current.rotation.y += delta * 0.13;
    }
    if (topperRef.current) {
      topperRef.current.rotation.y = state.clock.elapsedTime * 0.75;
      topperRef.current.position.y = 1.98 + Math.sin(state.clock.elapsedTime * 1.8) * 0.035;
    }
  });

  return (
    <group ref={cakeGroup} position={[0, -0.15, 0]}>
      {/* Brushed Champagne Rose-Gold Pedestal Stand */}
      <mesh geometry={pedestalGeom} receiveShadow>
        <meshStandardMaterial color="#e0bea6" metalness={0.85} roughness={0.22} />
      </mesh>

      {/* Tier 1 (Bottom - Muted Plum-Rose Velvet Buttercream) */}
      <mesh position={[0, -0.3, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.4, 1.42, 0.68, 48]} />
        <meshStandardMaterial
          color="#732b42"
          bumpMap={buttercream.bump}
          bumpScale={0.012}
          roughness={0.76}
          metalness={0.02}
        />
      </mesh>

      {/* Tier 2 (Middle - Soft Dusty Blush Buttercream) */}
      <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.05, 1.06, 0.62, 48]} />
        <meshStandardMaterial
          color="#e4c2c7"
          bumpMap={buttercream.bump}
          bumpScale={0.012}
          roughness={0.74}
          metalness={0.02}
        />
      </mesh>

      {/* Tier 3 (Top - Warm Silk Ivory Buttercream) */}
      <mesh position={[0, 0.87, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.7, 0.72, 0.44, 48]} />
        <meshStandardMaterial
          color="#f8f0e8"
          bumpMap={buttercream.bump}
          bumpScale={0.01}
          roughness={0.7}
          metalness={0.02}
        />
      </mesh>

      {/* Champagne Rose-Gold Rim */}
      <mesh position={[0, 1.08, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.68, 0.036, 16, 48]} />
        <meshStandardMaterial color="#e0bea6" metalness={0.85} roughness={0.2} />
      </mesh>

      {/* Buttercream Pearl Piping */}
      {[...bottomPearls, ...middlePearls, ...topPearls].map((pos, idx) => (
        <mesh key={idx} position={pos}>
          <sphereGeometry args={[0.042, 10, 10]} />
          <meshStandardMaterial color="#faf3eb" roughness={0.62} />
        </mesh>
      ))}

      {/* Elevated Brushed-Gold Heart Topper */}
      <mesh position={[0, 1.5, 0]}>
        <cylinderGeometry args={[0.011, 0.011, 0.84, 8]} />
        <meshStandardMaterial color="#d4af7a" metalness={0.88} roughness={0.2} />
      </mesh>
      <mesh ref={topperRef} geometry={heartGeom} position={[0, 1.98, 0]}>
        <meshStandardMaterial color="#dfb08c" metalness={0.85} roughness={0.22} />
      </mesh>

      {/* Beeswax Candles */}
      {candlePositions.map((pos, idx) => (
        <Candle key={idx} position={pos} lit={candlesLit} seed={idx} onClick={onToggleCandles} />
      ))}
    </group>
  );
}

export function BirthdayCake3D({ candlesLit, onToggleCandles }: BirthdayCake3DProps) {
  return (
    <ViewportAwareCanvas cameraPosition={[0, 1.2, 6.2]} fov={42}>
      <StudioEnvironment />
      <ambientLight intensity={0.85} color="#faefe6" />
      <directionalLight position={[-2, 5, 6]} intensity={1.7} color="#fff2e2" />
      <spotLight position={[4, 7, 5]} angle={0.5} penumbra={0.8} intensity={2.6} color="#ffe8d6" />

      <CakeAssembly candlesLit={candlesLit} onToggleCandles={onToggleCandles} />

      {/* Muted Champagne, Blush, Ivory & Twilight Lavender Balloons */}
      <FloatingBalloon position={[-2.35, 1.25, -1.2]} color="#e8c5b0" seed={1} />
      <FloatingBalloon position={[-1.95, 2.05, -2.0]} color="#c98492" seed={2} />
      <FloatingBalloon position={[2.35, 1.35, -1.1]} color="#f2e7df" seed={3} />
      <FloatingBalloon position={[1.95, 2.15, -1.9]} color="#8f3850" seed={4} />
      <FloatingBalloon position={[-2.9, 0.3, -2.1]} color="#b59fd1" seed={5} />
      <FloatingBalloon position={[2.85, 0.45, -2.2]} color="#dfb5ba" seed={6} />

      <OrbitControls
        enableZoom={false}
        enablePan={false}
        minPolarAngle={Math.PI / 3}
        maxPolarAngle={Math.PI / 1.85}
        rotateSpeed={0.65}
      />
    </ViewportAwareCanvas>
  );
}
