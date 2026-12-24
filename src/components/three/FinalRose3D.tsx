import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ViewportAwareCanvas } from './ViewportAwareCanvas';
import { StudioEnvironment } from './StudioEnvironment';
import { Rose3D } from './Rose3D';
import { createSculptedHeartGeometry, getSoftGlowTexture } from './ProceduralGeometries';

function EnchantedDomeBase() {
  const fireflyRef = useRef<THREE.Points>(null);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);

  const fireflyPos = useMemo(() => {
    const arr = new Float32Array(36 * 3);
    for (let i = 0; i < 36; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * 0.95;
      arr[i * 3] = Math.cos(a) * r;
      arr[i * 3 + 1] = -0.8 + Math.random() * 2.1;
      arr[i * 3 + 2] = Math.sin(a) * r;
    }
    return arr;
  }, []);

  useFrame((state) => {
    if (fireflyRef.current) {
      fireflyRef.current.rotation.y = state.clock.elapsedTime * 0.2;
      fireflyRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.9) * 0.05;
    }
  });

  return (
    <group position={[0, -0.35, 0]}>
      {/* Stepped Deep Obsidian Velvet & Champagne Rose-Gold Plinth Base */}
      <mesh position={[0, -1.22, 0]}>
        <cylinderGeometry args={[1.64, 1.72, 0.14, 48]} />
        <meshStandardMaterial color="#120c18" metalness={0.35} roughness={0.28} />
      </mesh>
      <mesh position={[0, -1.11, 0]}>
        <cylinderGeometry args={[1.5, 1.54, 0.1, 48]} />
        <meshStandardMaterial color="#1a1122" metalness={0.35} roughness={0.25} />
      </mesh>
      <mesh position={[0, -1.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.5, 0.028, 16, 48]} />
        <meshStandardMaterial color="#e0bea6" metalness={0.86} roughness={0.2} />
      </mesh>

      {/* Crystal Glass Cloche Dome reflecting StudioEnvironment */}
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[1.45, 1.45, 2.2, 42, 1, true]} />
        <meshPhysicalMaterial
          color="#fff7f2"
          transparent
          opacity={0.14}
          roughness={0.04}
          metalness={0.08}
          clearcoat={1}
          clearcoatRoughness={0.04}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, 1.14, 0]}>
        <sphereGeometry args={[1.45, 42, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshPhysicalMaterial
          color="#fff7f2"
          transparent
          opacity={0.14}
          roughness={0.04}
          metalness={0.08}
          clearcoat={1}
          clearcoatRoughness={0.04}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Top Finial */}
      <mesh position={[0, 2.62, 0]}>
        <sphereGeometry args={[0.085, 20, 20]} />
        <meshStandardMaterial color="#d4af7a" metalness={0.88} roughness={0.2} />
      </mesh>

      {/* Warm Amber Fireflies inside the Dome */}
      <points ref={fireflyRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[fireflyPos, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={glowTex}
          color="#ffe6b3"
          size={0.13}
          transparent
          opacity={0.8}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>
    </group>
  );
}

function FinaleHearts() {
  const ref = useRef<THREE.Group>(null);
  const geom = useMemo(() => createSculptedHeartGeometry(0.14), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);

  const hearts = useMemo(
    () =>
      Array.from({ length: 8 }, (_, i) => ({
        angle: (i / 8) * Math.PI * 2,
        radius: 2.15 + (i % 2) * 0.3,
        y: -0.5 + (i % 4) * 0.45,
        color: i % 2 === 0 ? '#c97b84' : '#d4af7a',
      })),
    []
  );

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    ref.current.children.forEach((child, idx) => {
      const h = hearts[idx];
      child.position.x = Math.cos(h.angle + t * 0.24) * h.radius;
      child.position.z = Math.sin(h.angle + t * 0.24) * h.radius;
      child.position.y = h.y + Math.sin(t * 0.9 + idx) * 0.14;
      child.rotation.y = Math.sin(t * 0.5 + idx) * 0.4;
    });
  });

  return (
    <group>
      <sprite position={[0, 0.2, -1]} scale={[5.2, 5.2, 1]}>
        <spriteMaterial
          map={glowTex}
          color="#e6b8a2"
          transparent
          opacity={0.22}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>
      <group ref={ref}>
        {hearts.map((h, i) => (
          <mesh key={i} geometry={geom}>
            <meshStandardMaterial color={h.color} metalness={0.5} roughness={0.26} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

export function FinalRose3D() {
  return (
    <ViewportAwareCanvas cameraPosition={[0, 0.35, 5.6]} fov={40}>
      <StudioEnvironment />
      <ambientLight intensity={1.0} color="#faefe6" />
      <directionalLight position={[1, 5, 6]} intensity={1.9} color="#fff2e2" />
      <spotLight position={[3, 6, 5]} angle={0.45} penumbra={0.8} intensity={3.2} color="#ffe6cc" />
      <pointLight position={[-3, 1, 4]} intensity={1.5} color="#d99b9b" />
      <Rose3D position={[0, 0.24, 0]} rotation={[0.4, 0, 0.05]} scale={0.96} colorTone="crimson" spinSpeed={0.18} />
      <EnchantedDomeBase />
      <FinaleHearts />
    </ViewportAwareCanvas>
  );
}
