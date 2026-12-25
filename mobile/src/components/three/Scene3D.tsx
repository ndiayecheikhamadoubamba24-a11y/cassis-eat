import { Component, type ReactNode } from 'react';
import { View, type ViewStyle } from 'react-native';
import { Canvas } from './fiber';

/** Affiche le repli si la 3D plante (téléphone sans OpenGL ES 3, pilote défaillant…). */
class Garde extends Component<{ repli: ReactNode; children: ReactNode }, { erreur: boolean }> {
  state = { erreur: false };
  static getDerivedStateFromError() { return { erreur: true }; }
  componentDidCatch(e: unknown) { console.warn('[3D] désactivée :', e); }
  render() { return this.state.erreur ? this.props.repli : this.props.children; }
}

/** Petite scène 3D légère : résolution limitée pour ménager les téléphones d'entrée de gamme. */
export function Scene3D({ style, repli, camera = [0, 2.2, 4.2], children }: { style: ViewStyle; repli: ReactNode; camera?: [number, number, number]; children: ReactNode }) {
  return (
    <View style={style} pointerEvents="none">
      <Garde repli={repli}>
        <Canvas dpr={[1, 1.5]} gl={{ antialias: true, alpha: true }} camera={{ position: camera, fov: 40 }} style={{ flex: 1, backgroundColor: 'transparent' }}>
          <ambientLight intensity={0.75} />
          <directionalLight position={[3, 5, 4]} intensity={1.6} color="#FFE9C9" />
          <directionalLight position={[-4, 2, -2]} intensity={0.5} color="#B9CC8E" />
          {children}
        </Canvas>
      </Garde>
    </View>
  );
}
