import { Environment, Lightformer } from '@react-three/drei';

/**
 * Pure GPU-rendered studio HDR lighting environment (no external HDR downloads)
 * so glass, brushed gold, quartz, and silk reflect warm natural highlights.
 */
export function StudioEnvironment() {
  return (
    <Environment resolution={256} frames={1}>
      <group rotation={[-Math.PI / 3, 0, 0]}>
        {/* Warm candlelight overhead softbox */}
        <Lightformer
          form="circle"
          intensity={2.4}
          color="#ffe6cc"
          scale={[6, 6, 1]}
          position={[0, 4, 2]}
        />
        {/* Soft dusty rose key bounce */}
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#f4c7c3"
          scale={[8, 4, 1]}
          position={[-5, 1, 3]}
          target={[0, 0, 0]}
        />
        {/* Cool twilight rim */}
        <Lightformer
          form="rect"
          intensity={1.3}
          color="#d8c8eb"
          scale={[8, 4, 1]}
          position={[5, 0, -2]}
          target={[0, 0, 0]}
        />
        {/* Warm floor bounce */}
        <Lightformer
          form="ring"
          intensity={0.9}
          color="#d49b7e"
          scale={[10, 10, 1]}
          position={[0, -5, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        />
      </group>
    </Environment>
  );
}
