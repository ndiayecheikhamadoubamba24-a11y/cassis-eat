import { Ionicons } from '@expo/vector-icons';
import { useRef } from 'react';
import { View, type ViewStyle } from 'react-native';
import type { Group, Mesh } from 'three';
import { C } from '../../constants/theme';
import { useFrame } from './fiber';
import { Scene3D } from './Scene3D';

const H = 1.9; // hauteur intérieure du bocal

/** Bocal de la cagnotte : le niveau suit le nombre de repas finançables, des pièces tombent dedans. */
function Bocal({ niveau }: { niveau: number }) {
  const tout = useRef<Group>(null);
  const remplissage = useRef<Mesh>(null);
  const pieces = useRef<(Group | null)[]>([]);
  const cible = Math.min(0.95, Math.max(0.06, niveau));
  useFrame(({ clock }, dt) => {
    const t = clock.getElapsedTime();
    if (tout.current) tout.current.rotation.y = Math.sin(t * 0.5) * 0.35;
    const m = remplissage.current;
    if (m) {
      const h = m.scale.y + (cible - m.scale.y) * Math.min(1, dt * 2.5); // monte doucement à l'ouverture
      m.scale.y = Math.max(0.001, h);
      m.position.y = -H / 2 + (H * m.scale.y) / 2;
    }
    pieces.current.forEach((p, i) => {
      if (!p) return;
      const k = (t * 0.55 + i / 3) % 1;
      const fond = -H / 2 + H * (remplissage.current?.scale.y ?? cible);
      p.position.set((i - 1) * 0.28, 1.9 - k * (1.9 - fond), 0);
      p.rotation.set(t * 3 + i, t * 2, 0);
      p.visible = k < 0.97;
    });
  });
  return (
    <group ref={tout} rotation={[0.18, 0, 0]}>
      {/* contenu orange */}
      <mesh ref={remplissage} scale={[1, 0.001, 1]}><cylinderGeometry args={[0.86, 0.86, H, 40]} /><meshStandardMaterial color={C.orange} roughness={0.5} /></mesh>
      {/* verre */}
      <mesh><cylinderGeometry args={[0.95, 0.95, H + 0.1, 40, 1, true]} /><meshStandardMaterial color="#FFFFFF" transparent opacity={0.22} roughness={0.05} metalness={0.1} depthWrite={false} side={2} /></mesh>
      <mesh position={[0, -H / 2 - 0.05, 0]}><cylinderGeometry args={[0.95, 0.95, 0.06, 40]} /><meshStandardMaterial color="#FFFFFF" transparent opacity={0.35} /></mesh>
      {/* couvercle ouvert (fente) */}
      <mesh position={[0, H / 2 + 0.06, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.78, 0.09, 12, 40]} /><meshStandardMaterial color={C.vert} roughness={0.5} /></mesh>
      {/* étiquette */}
      <mesh position={[0, 0.05, 0.955]}><planeGeometry args={[0.9, 0.5]} /><meshStandardMaterial color={C.vert} /></mesh>
      {/* cœur blanc : deux disques + un carré tourné */}
      <group position={[0, 0.06, 0.957]}>
        <mesh position={[-0.065, 0.04, 0]}><circleGeometry args={[0.085, 24]} /><meshStandardMaterial color="#FFFFFF" /></mesh>
        <mesh position={[0.065, 0.04, 0]}><circleGeometry args={[0.085, 24]} /><meshStandardMaterial color="#FFFFFF" /></mesh>
        <mesh position={[0, -0.03, 0.001]} rotation={[0, 0, Math.PI / 4]}><planeGeometry args={[0.17, 0.17]} /><meshStandardMaterial color="#FFFFFF" /></mesh>
      </group>
      {/* pièces qui tombent */}
      {[0, 1, 2].map((i) => (
        <group key={i} ref={(g) => { pieces.current[i] = g; }}>
          <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.16, 0.16, 0.05, 24]} /><meshStandardMaterial color="#F2B84B" metalness={0.6} roughness={0.3} /></mesh>
        </group>
      ))}
    </group>
  );
}

export function Bocal3D({ niveau, size = 170, style }: { niveau: number; size?: number; style?: ViewStyle }) {
  const repli = <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="heart" size={size * 0.4} color={C.gold} /></View>;
  return <Scene3D style={{ width: size, height: size, ...style }} repli={repli} camera={[0, 1.1, 5.6]}><Bocal niveau={niveau} /></Scene3D>;
}
