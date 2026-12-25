import { Ionicons } from '@expo/vector-icons';
import { useRef } from 'react';
import { View, type ViewStyle } from 'react-native';
import type { Group, Mesh } from 'three';
import { C } from '../../constants/theme';
import { useFrame } from './fiber';
import { Scene3D } from './Scene3D';

/** Un plat de thiéboudienne en 3D qui tourne doucement, avec sa vapeur. */
function Plat() {
  const plat = useRef<Group>(null);
  const vapeur = useRef<(Mesh | null)[]>([]);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (plat.current) { plat.current.rotation.y = t * 0.6; plat.current.position.y = Math.sin(t * 1.6) * 0.05; }
    vapeur.current.forEach((m, i) => {
      if (!m) return;
      const k = (t * 0.45 + i / 3) % 1;
      m.position.set(Math.sin(t * 2 + i * 2) * 0.12 + (i - 1) * 0.35, 0.45 + k * 1.1, 0);
      m.scale.setScalar(0.12 + k * 0.16);
      const mat = m.material as { opacity: number };
      mat.opacity = 0.55 * (1 - k) * Math.min(1, k * 6);
    });
  });
  return (
    <group rotation={[0.42, 0, 0]}>
      <group ref={plat}>
        {/* assiette */}
        <mesh position={[0, -0.06, 0]}><cylinderGeometry args={[1.45, 1.2, 0.14, 48]} /><meshStandardMaterial color="#FFFFFF" roughness={0.35} /></mesh>
        <mesh position={[0, 0.01, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.38, 0.06, 12, 48]} /><meshStandardMaterial color="#F1ECE2" roughness={0.4} /></mesh>
        {/* riz rouge */}
        <mesh position={[0, 0.12, 0]} scale={[1, 0.32, 1]}><sphereGeometry args={[1.05, 36, 18]} /><meshStandardMaterial color="#D9682B" roughness={0.85} /></mesh>
        {/* poisson */}
        <mesh position={[-0.1, 0.42, 0.05]} rotation={[0, 0.5, Math.PI / 2]} scale={[1, 1, 0.75]}><capsuleGeometry args={[0.2, 0.75, 6, 16]} /><meshStandardMaterial color="#8C5A3C" roughness={0.6} /></mesh>
        <mesh position={[0.34, 0.42, 0.33]} rotation={[0, 0.5, 0]}><coneGeometry args={[0.16, 0.28, 3]} /><meshStandardMaterial color="#7A4A2F" /></mesh>
        {/* légumes */}
        <mesh position={[0.62, 0.3, -0.25]} rotation={[0.3, 0, 1.2]}><cylinderGeometry args={[0.09, 0.05, 0.5, 12]} /><meshStandardMaterial color={C.orange} /></mesh>
        <mesh position={[-0.6, 0.3, -0.35]}><sphereGeometry args={[0.18, 16, 12]} /><meshStandardMaterial color="#4F7A2B" roughness={0.7} /></mesh>
        <mesh position={[-0.45, 0.28, 0.55]}><sphereGeometry args={[0.15, 16, 12]} /><meshStandardMaterial color="#F2B84B" roughness={0.6} /></mesh>
        <mesh position={[0.5, 0.28, 0.5]} scale={[1, 0.6, 1]}><sphereGeometry args={[0.2, 16, 12]} /><meshStandardMaterial color="#6E8545" roughness={0.7} /></mesh>
      </group>
      {[0, 1, 2].map((i) => (
        <mesh key={i} ref={(m) => { vapeur.current[i] = m; }}><sphereGeometry args={[1, 12, 8]} /><meshStandardMaterial color="#FFFFFF" transparent opacity={0.4} depthWrite={false} /></mesh>
      ))}
    </group>
  );
}

export function Plat3D({ size = 120, style }: { size?: number; style?: ViewStyle }) {
  const repli = <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="restaurant" size={size * 0.42} color={C.orange} /></View>;
  return <Scene3D style={{ width: size, height: size, ...style }} repli={repli} camera={[0, 1.6, 4.4]}><Plat /></Scene3D>;
}
