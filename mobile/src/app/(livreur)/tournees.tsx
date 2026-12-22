import { haversineKm } from '@cassis/shared';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { api } from '../../api/client';
import { Btn, Empty, Header, Notice, s, StatutPill } from '../../components/ui';
import { C, F } from '../../constants/theme';
import { nombreEnAttente, synchroniser } from '../../lib/offlineSync';
import { useSession } from '../../lib/session';

export interface LivraisonRow {
  id: number; statut: string;
  commande: { id: number; reference: string; statut: string; prison: { id: number; nom: string; ville: string; latitude: number; longitude: number };
    detenu: { nom: string; numero_cellule: string; regime_alimentaire: string | null }; lignes: { quantite: number; produit: { nom: string } }[] };
}

const REFRESH_MS = 20000;

export default function Tournees() {
  const { user, logout } = useSession();
  const [rows, setRows] = useState<LivraisonRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ordre, setOrdre] = useState<number[] | null>(null);
  const [attente, setAttente] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await api<LivraisonRow[]>('/livraisons?statut=en_attente,recuperee,a_valider'));
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
      setAttente(await nombreEnAttente().catch(() => 0));
    }
  }, []);

  useFocusEffect(useCallback(() => { void load(); }, [load]));
  useEffect(() => {
    const t = setInterval(load, REFRESH_MS); // rafraîchissement automatique de la tournée
    return () => clearInterval(t);
  }, [load]);

  const groupes = useMemo(() => {
    const map = new Map<number, { prison: LivraisonRow['commande']['prison']; items: LivraisonRow[] }>();
    rows.forEach((r) => {
      const g = map.get(r.commande.prison.id) ?? { prison: r.commande.prison, items: [] };
      g.items.push(r);
      map.set(r.commande.prison.id, g);
    });
    const list = [...map.values()];
    return ordre ? list.sort((a, b) => ordre.indexOf(a.prison.id) - ordre.indexOf(b.prison.id)) : list;
  }, [rows, ordre]);

  /** Itinéraire glouton : prison la plus proche, puis la plus proche de celle-ci, etc. */
  const optimiser = async () => {
    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (!granted) return Alert.alert('Localisation', 'Autorisez la localisation pour optimiser la tournée.');
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    let cur = { lat: pos.coords.latitude, lng: pos.coords.longitude };
    const reste = groupes.map((g) => g.prison);
    const res: number[] = [];
    while (reste.length) {
      reste.sort((a, b) => haversineKm(cur.lat, cur.lng, a.latitude, a.longitude) - haversineKm(cur.lat, cur.lng, b.latitude, b.longitude));
      const next = reste.shift()!;
      res.push(next.id);
      cur = { lat: next.latitude, lng: next.longitude };
    }
    setOrdre(res);
  };

  const prendre = async (r: LivraisonRow) => {
    try {
      await api(`/commandes/${r.commande.id}/status`, { method: 'PUT', body: { statut: 'en_livraison' } });
      await load();
    } catch (e) {
      Alert.alert('Erreur', (e as Error).message);
    }
  };

  return (
    <View style={s.screen}>
      <Header title="Mes tournées" subtitle={`Bonjour ${user?.nom}`} back={false} right={
        <Pressable onPress={async () => { await logout(); router.replace('/login'); }} style={st.logout} accessibilityLabel="Déconnexion">
          <Ionicons name="log-out-outline" size={20} color={C.white} />
        </Pressable>} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={C.mint} />}>
        {attente > 0 && (
          <Pressable onPress={async () => { await synchroniser(); await load(); }}>
            <Notice tone="warn" icon="cloud-upload-outline">{attente} preuve(s) enregistrée(s) hors-ligne en attente d'envoi. Touchez pour réessayer.</Notice>
          </Pressable>
        )}
        {error && <Notice tone="error" icon="alert-circle-outline">{error}</Notice>}
        {groupes.length > 1 && <Btn label="Optimiser l'itinéraire (GPS)" icon="navigate" color={C.card} onPress={optimiser} />}
        {!loading && groupes.length === 0 && <Empty text="Aucune livraison assignée pour le moment." icon="bicycle-outline" />}
        {groupes.map((g, i) => (
          <View key={g.prison.id} style={{ gap: 8 }}>
            <View style={st.prison}>
              <View style={st.num}><Text style={st.numText}>{i + 1}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={st.prisonNom}>{g.prison.nom}</Text>
                <Text style={st.meta}>{g.items.length} colis · {g.prison.ville}</Text>
              </View>
            </View>
            {g.items.map((r) => (
              <View key={r.id} style={st.colis}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={st.ref}>{r.commande.reference}</Text>
                  <StatutPill statut={r.commande.statut} />
                </View>
                <Text style={st.detenu}>{r.commande.detenu?.nom} · cellule {r.commande.detenu?.numero_cellule || '—'}</Text>
                {r.commande.detenu?.regime_alimentaire === 'diabetique' && <Text style={st.diab}>🩺 Régime diabétique</Text>}
                <Text style={st.meta}>{r.commande.lignes.map((l) => `${l.quantite}× ${l.produit.nom}`).join(' · ') || 'Repas solidaire'}</Text>
                {r.commande.statut === 'en_preparation' && <Btn label="Récupérer le colis" icon="cube-outline" color={C.card} onPress={() => prendre(r)} />}
                {r.commande.statut === 'en_livraison' && r.statut !== 'a_valider' && (
                  <Btn label="Valider la livraison" icon="camera" onPress={() => router.push({ pathname: '/validation', params: { id: String(r.id), reference: r.commande.reference, detenu: r.commande.detenu?.nom } })} />
                )}
                {r.statut === 'a_valider' && <Text style={[st.meta, { color: C.mint }]}>✓ Preuves envoyées — en attente de l'établissement</Text>}
              </View>
            ))}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  logout: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.deep, alignItems: 'center', justifyContent: 'center' },
  prison: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  num: { width: 30, height: 30, borderRadius: 15, backgroundColor: C.orange, alignItems: 'center', justifyContent: 'center' },
  numText: { color: C.white, fontFamily: F.bold },
  prisonNom: { color: C.white, fontFamily: F.bold, fontSize: 14 },
  meta: { color: C.soft, fontFamily: F.regular, fontSize: 11.5 },
  colis: { backgroundColor: C.deep, borderRadius: 16, padding: 14, gap: 6, marginLeft: 14, borderLeftWidth: 3, borderLeftColor: C.mint },
  ref: { color: C.mint, fontFamily: F.bold, fontSize: 12 },
  detenu: { color: C.white, fontFamily: F.semi, fontSize: 14 },
  diab: { color: '#9EC5FF', fontFamily: F.semi, fontSize: 11.5 },
});
