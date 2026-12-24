import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ViewportAwareCanvas } from './ViewportAwareCanvas';
import { StudioEnvironment } from './StudioEnvironment';
import { createSculptedHeartGeometry, getSoftGlowTexture } from './ProceduralGeometries';
import { getRoseQuartzTextures } from './NaturalTextures';

interface CrystalHeart3DProps {
  pulseKey: number;
  onHeartClick: () => void;
}

function InteractiveHeartMesh({ pulseKey, onHeartClick }: CrystalHeart3DProps) {
  const heartRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const orbitRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const lastPulseRef = useRef(0);
  const burstStrength = useRef(0);

  const mainGeom = useMemo(() => createSculptedHeartGeometry(1.36), []);
  const miniGeom = useMemo(() => createSculptedHeartGeometry(0.14), []);
  const quartz = useMemo(() => getRoseQuartzTextures(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);

  if (pulseKey !== lastPulseRef.current) {
    lastPulseRef.current = pulseKey;
    burstStrength.current = 1;
  }

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    burstStrength.current = THREE.MathUtils.lerp(burstStrength.current, 0, delta * 3.2);

    if (heartRef.current) {
      const heartbeat = 1 + Math.pow(Math.max(0, Math.sin(t * 2.5)), 6) * 0.045;
      const hoverBoost = hovered ? 1.06 : 1;
      const clickBoost = 1 + burstStrength.current * 0.14;
      const targetScale = heartbeat * hoverBoost * clickBoost;
      heartRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), delta * 8);
      heartRef.current.rotation.y = Math.sin(t * 0.55) * 0.36 + (hovered ? state.pointer.x * 0.3 : 0);
      heartRef.current.rotation.x = Math.cos(t * 0.45) * 0.06 + (hovered ? -state.pointer.y * 0.18 : 0);
      heartRef.current.position.y = Math.sin(t * 1.2) * 0.08;
    }

    if (ringRef.current) {
      const ringScale = 1.2 + (1 - burstStrength.current) * 1.75;
      ringRef.current.scale.setScalar(burstStrength.current > 0.02 ? ringScale : 0.001);
      const mat = ringRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = burstStrength.current * 0.55;
    }

    if (orbitRef.current) {
      orbitRef.current.rotation.y = t * 0.38;
      orbitRef.current.rotation.z = Math.sin(t * 0.3) * 0.15;
    }
  });

  const miniPositions = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return [Math.cos(a) * 2.1, Math.sin(a * 2) * 0.38, Math.sin(a) * 2.1] as [
          number,
          number,
          number,
        ];
      }),
    []
  );

  return (
    <group>
      {/* Polished Natural Rose-Quartz Heart */}
      <mesh
        ref={heartRef}
        geometry={mainGeom}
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
        <meshPhysicalMaterial
          map={quartz.map}
          bumpMap={quartz.bump}
          bumpScale={0.015}
          roughness={0.18}
          metalness={0.06}
          clearcoat={0.85}
          clearcoatRoughness={0.1}
          emissive="#8a3342"
          emissiveIntensity={hovered ? 0.25 : 0.12}
        />
      </mesh>

      <sprite position={[0, 0, -0.5]} scale={[4.4, 4.4, 4.4]}>
        <spriteMaterial
          map={glowTex}
          color="#e6b8a2"
          transparent
          opacity={0.28}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>

      <mesh ref={ringRef}>
        <torusGeometry args={[1.15, 0.024, 12, 48]} />
        <meshBasicMaterial color="#e6c39c" transparent opacity={0} />
      </mesh>

      {/* Subtle orbiting champagne-gold & quartz accents */}
      <group ref={orbitRef}>
        {miniPositions.map((pos, idx) => (
          <mesh key={idx} geometry={miniGeom} position={pos} rotation={[0, idx * 0.8, 0]}>
            <meshStandardMaterial
              color={idx % 2 === 0 ? '#d4af7a' : '#d99b9b'}
              metalness={0.75}
              roughness={0.24}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

export function CrystalHeart3D({ pulseKey, onHeartClick }: CrystalHeart3DProps) {
  return (
    <ViewportAwareCanvas cameraPosition={[0, 0.15, 5.2]} fov={42}>
      <StudioEnvironment />
      <ambientLight intensity={0.85} color="#faefe6" />
      <directionalLight position={[-2, 4, 6]} intensity={1.7} color="#fff1e6" />
      <spotLight position={[4, 5, 6]} angle={0.5} penumbra={0.8} intensity={2.8} color="#ffe6cc" />
      <InteractiveHeartMesh pulseKey={pulseKey} onHeartClick={onHeartClick} />
    </ViewportAwareCanvas>
  );
}
