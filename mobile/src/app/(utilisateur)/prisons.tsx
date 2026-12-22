import { commandeOuverte, haversineKm, type Prison } from '@cassis/shared';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import PrisonMap from '../../components/PrisonMap';
import { Header, Notice, s } from '../../components/ui';
import { FALLBACK_PRISONS } from '../../constants/fallbackData';
import { C, F } from '../../constants/theme';
import { useCart } from '../../lib/cart';
import { useData } from '../../lib/useData';

export default function Prisons() {
  const { data, offline } = useData<Prison[]>('/prisons', FALLBACK_PRISONS);
  const cart = useCart();
  const [vue, setVue] = useState<'liste' | 'carte'>('liste');
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    (async () => {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (!granted) return;
      const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }).catch(() => null);
      if (p) setPos({ lat: p.coords.latitude, lng: p.coords.longitude });
    })();
  }, []);

  const liste = useMemo(() => data
    .map((p) => ({ ...p, distance: pos ? haversineKm(pos.lat, pos.lng, p.latitude, p.longitude) : null, ouvert: commandeOuverte(p.heure_limite_commande) }))
    .sort((a, b) => Number(b.ouvert) - Number(a.ouvert) || (a.distance ?? 0) - (b.distance ?? 0)), [data, pos]);

  const choisir = useCallback((id: number) => {
    const p = data.find((x) => x.id === id);
    if (!p) return;
    if (!commandeOuverte(p.heure_limite_commande)) {
      Alert.alert('Établissement fermé', `Les commandes pour ${p.nom} sont closes depuis ${p.heure_limite_commande}. Revenez demain.`);
      return;
    }
    cart.setPrison(p);
    router.push({ pathname: '/commander/[prison_id]/detenu', params: { prison_id: String(p.id) } });
  }, [data, cart]);

  return (
    <View style={s.screen}>
      <Header title="Choisir l'établissement" subtitle="Étape 1 sur 5" right={
        <Pressable onPress={() => setVue(vue === 'liste' ? 'carte' : 'liste')} style={st.toggle} accessibilityLabel="Changer de vue">
          <Ionicons name={vue === 'liste' ? 'map-outline' : 'list-outline'} size={20} color={C.white} />
        </Pressable>} />
      {offline && <View style={{ paddingHorizontal: 16, marginBottom: 8 }}><Notice tone="warn" icon="cloud-offline-outline">Hors-ligne : liste de secours.</Notice></View>}
      {vue === 'carte' ? (
        <View style={{ flex: 1, margin: 16, borderRadius: 18, overflow: 'hidden' }}>
          <PrisonMap prisons={data} position={pos} onSelect={choisir} />
        </View>
      ) : (
        <FlatList
          data={liste}
          keyExtractor={(p) => String(p.id)}
          contentContainerStyle={{ padding: 16, gap: 10 }}
          renderItem={({ item: p }) => (
            <Pressable onPress={() => choisir(p.id)} style={[st.row, !p.ouvert && { opacity: 0.5 }]}>
              <View style={[st.icon, { backgroundColor: p.ouvert ? C.vert : '#718096' }]}><Ionicons name="business" size={20} color={C.white} /></View>
              <View style={{ flex: 1 }}>
                <Text style={st.nom}>{p.nom}</Text>
                <Text style={st.meta}>{p.ville}{p.distance !== null ? ` · ${p.distance.toFixed(1)} km` : ''}</Text>
                <Text style={[st.meta, { color: p.ouvert ? C.mint : C.gold }]}>
                  {p.ouvert ? `Commandes jusqu'à ${p.heure_limite_commande} · livraison ${p.heure_livraison}` : `Fermé — limite ${p.heure_limite_commande}`}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={C.soft} />
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const st = StyleSheet.create({
  toggle: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.orange, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.deep, borderRadius: 16, padding: 14 },
  icon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  nom: { color: C.white, fontFamily: F.semi, fontSize: 14 },
  meta: { color: C.soft, fontFamily: F.regular, fontSize: 11.5 },
});
