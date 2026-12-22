import { formatFCFA, type Commande } from '@cassis/shared';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { api } from '../../../api/client';
import { Card, Empty, Header, Notice, s, StatutPill } from '../../../components/ui';
import { C, F } from '../../../constants/theme';
import { TAB_BAR_SPACE } from './_layout';

type Row = Commande & { lignes: { quantite: number; produit: { nom: string } }[] };
const ETAPES = [['payee', 'Reçue'], ['en_preparation', 'Préparée'], ['en_livraison', 'Livraison'], ['livree', 'Livrée']] as const;
const ORDRE = ['en_attente_paiement', 'payee', 'en_preparation', 'en_livraison', 'livree'];

function Stepper({ statut }: { statut: string }) {
  if (statut === 'annulee') return <StatutPill statut="annulee" />;
  const idx = ORDRE.indexOf(statut);
  return (
    <View style={st.stepper}>
      {ETAPES.map(([id, label], i) => {
        const fait = idx >= ORDRE.indexOf(id);
        return (
          <View key={id} style={st.step}>
            <View style={st.stepLine}>
              {i > 0 && <View style={[st.bar, { backgroundColor: fait ? C.mint : C.card }]} />}
              <View style={[st.dot, { backgroundColor: fait ? C.mint : C.card }]}>{fait && <Ionicons name="checkmark" size={11} color={C.deep} />}</View>
              {i < ETAPES.length - 1 && <View style={[st.bar, { backgroundColor: idx > ORDRE.indexOf(id) ? C.mint : C.card }]} />}
            </View>
            <Text style={[st.stepLabel, fait && { color: C.white }]}>{label}</Text>
          </View>
        );
      })}
    </View>
  );
}

export default function Commandes() {
  const [data, setData] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await api<Row[]>('/commandes'));
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const enCours = data.filter((c) => ['payee', 'en_preparation', 'en_livraison'].includes(c.statut)).length;
  const livrees = data.filter((c) => c.statut === 'livree').length;

  return (
    <View style={s.screen}>
      <Header title="Mes commandes" subtitle="Suivi en temps réel de vos colis" back={false} />
      <FlatList
        data={data}
        keyExtractor={(c) => String(c.id)}
        contentContainerStyle={{ padding: 16, paddingBottom: TAB_BAR_SPACE, gap: 12 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={C.mint} />}
        ListHeaderComponent={
          <View style={{ gap: 12 }}>
            <View style={st.widget}>
              {[['En préparation', enCours], ['Livrées', livrees], ['Total', data.length]].map(([l, n]) => (
                <View key={l} style={{ flex: 1, alignItems: 'center' }}>
                  <Text style={st.wNum}>{n}</Text>
                  <Text style={st.wLabel}>{l}</Text>
                </View>
              ))}
            </View>
            {error && <Notice tone="error" icon="alert-circle-outline">{error}</Notice>}
          </View>
        }
        ListEmptyComponent={loading ? undefined : <Empty text="Aucune commande pour l'instant." icon="cart-outline" />}
        renderItem={({ item: c }) => (
          <Card>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
              <Text style={st.ref}>{c.reference}</Text>
              <Text style={st.montant}>{formatFCFA(c.montant_total)}</Text>
            </View>
            <Text style={st.detenu}>{c.detenu?.nom} · cellule {c.detenu?.numero_cellule || '—'}</Text>
            <Text style={st.meta}>{c.prison?.nom}</Text>
            <Text style={st.meta}>{new Date(c.created_at).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })}</Text>
            <Text style={[st.meta, { marginTop: 4 }]}>{c.lignes.map((l) => `${l.quantite}× ${l.produit?.nom}`).join(' · ')}</Text>
            <View style={{ marginTop: 12 }}>{c.statut === 'en_attente_paiement' ? <StatutPill statut={c.statut} /> : <Stepper statut={c.statut} />}</View>
          </Card>
        )}
      />
    </View>
  );
}

const st = StyleSheet.create({
  widget: { flexDirection: 'row', backgroundColor: C.deep, borderRadius: 18, paddingVertical: 14, borderWidth: 1, borderColor: C.mint + '44' },
  wNum: { color: C.white, fontFamily: F.bold, fontSize: 22 },
  wLabel: { color: C.soft, fontFamily: F.regular, fontSize: 11 },
  ref: { color: C.mint, fontFamily: F.bold, fontSize: 12 },
  montant: { color: C.white, fontFamily: F.bold, fontSize: 14 },
  detenu: { color: C.white, fontFamily: F.semi, fontSize: 14 },
  meta: { color: C.soft, fontFamily: F.regular, fontSize: 11.5 },
  stepper: { flexDirection: 'row' },
  step: { flex: 1, alignItems: 'center' },
  stepLine: { flexDirection: 'row', alignItems: 'center', width: '100%', justifyContent: 'center' },
  bar: { flex: 1, height: 3 },
  dot: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  stepLabel: { color: C.soft, fontFamily: F.semi, fontSize: 10, marginTop: 4 },
});
