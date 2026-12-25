import { formatFCFA, PRIX_REPAS_SOLIDAIRE, type CagnotteMouvement, type CagnotteSolde } from '@cassis/shared';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Card, Empty, Field, Header, Notice, s, StatutPill } from '../../../components/ui';
import { PaiementFlow } from '../../../components/PaiementFlow';
import { C, F } from '../../../constants/theme';
import { useData } from '../../../lib/useData';
import { TAB_BAR_SPACE } from './_layout';
import { api } from '../../../api/client';
import { Bocal3D } from '../../../components/three/Bocal3D';

/** Niveau « plein » du bocal 3D : 150 repas finançables. */
const OBJECTIF_REPAS = 150;

type Demande = { id: number; statut: string; beneficiaire: string; prison: string; created_at: string };

export default function Cagnotte() {
  const params = useLocalSearchParams<{ onglet?: string }>();
  const [onglet, setOnglet] = useState<'apropos' | 'donner' | 'demandes'>('apropos');
  useEffect(() => { if (params.onglet === 'donner') setOnglet('donner'); }, [params.onglet]);

  const solde = useData<CagnotteSolde>('/cagnotte/solde', { solde: 148200, total_contributions: 0, total_depenses: 0, repas_disponibles: 59 });
  const mvts = useData<CagnotteMouvement[]>('/cagnotte/mouvements', []);
  const demandes = useData<Demande[]>('/demandes-solidaires', []);
  const [montant, setMontant] = useState(5000);
  const [libre, setLibre] = useState('');

  const total = libre ? Number(libre.replace(/\D/g, '')) : montant;

  return (
    <View style={s.screen}>
      <Header title="Cagnotte solidaire" subtitle="Transparente et vérifiable" back={false} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: TAB_BAR_SPACE, gap: 14 }}>
        <View style={st.hero}>
          <Bocal3D niveau={Math.floor(Math.max(solde.data.solde, 0) / PRIX_REPAS_SOLIDAIRE) / OBJECTIF_REPAS} size={170} style={{ marginTop: -8, marginBottom: -6 }} />
          <Text style={st.heroLabel}>Solde disponible</Text>
          <Text style={st.heroValue}>{formatFCFA(solde.data.solde)}</Text>
          <View style={st.heroBadge}><Ionicons name="restaurant" size={14} color={C.deep} /><Text style={st.heroBadgeText}>{Math.floor(Math.max(solde.data.solde, 0) / PRIX_REPAS_SOLIDAIRE)} repas finançables</Text></View>
        </View>

        <View style={st.tabs}>
          {([['apropos', 'À propos'], ['donner', 'Donner'], ['demandes', 'Demandes']] as const).map(([id, l]) => (
            <Pressable key={id} onPress={() => setOnglet(id)} style={[st.tab, onglet === id && { backgroundColor: C.orange }]}>
              <Text style={[st.tabText, onglet === id && { color: C.white }]}>{l}</Text>
            </Pressable>
          ))}
        </View>

        {onglet === 'apropos' && (
          <>
            <Card style={{ gap: 8 }}>
              <Text style={s.h2}>Notre mission</Text>
              <Text style={s.body}>Offrir un repas digne aux détenus sans famille ni ressources. Chaque don est inscrit dans un grand livre qui ne peut être ni modifié ni effacé.</Text>
              <Text style={s.body}>• Un repas solidaire coûte <Text style={{ color: C.white, fontFamily: F.bold }}>{formatFCFA(PRIX_REPAS_SOLIDAIRE)}</Text>.</Text>
              <Text style={s.body}>• Les bénéficiaires sont vérifiés par l'établissement : présence, isolement, absence de visites.</Text>
              <Text style={s.body}>• Leur identité reste anonyme dans l'application.</Text>
            </Card>
            <Text style={s.h2}>Derniers mouvements</Text>
            {mvts.data.length === 0 && <Empty text="Aucun mouvement." />}
            {mvts.data.slice(0, 15).map((m) => (
              <View key={m.id} style={st.mvt}>
                <Ionicons name={m.type === 'contribution' ? 'arrow-down-circle' : 'arrow-up-circle'} size={22} color={m.type === 'contribution' ? C.success : C.gold} />
                <View style={{ flex: 1 }}>
                  <Text style={st.mvtTitle}>{m.type === 'contribution' ? 'Don reçu' : m.type === 'allocation' ? 'Repas offert' : 'Dépense'}</Text>
                  <Text style={st.mvtDate}>{new Date(m.created_at).toLocaleDateString('fr-FR')}</Text>
                </View>
                <Text style={[st.mvtMontant, { color: m.type === 'contribution' ? C.success : C.gold }]}>{m.type === 'contribution' ? '+' : '−'}{m.montant.toLocaleString('fr-FR')}</Text>
              </View>
            ))}
          </>
        )}

        {onglet === 'donner' && (
          <>
            <Text style={s.h2}>Choisissez un montant</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {[2500, 5000, 10000].map((m) => (
                <Pressable key={m} onPress={() => { setMontant(m); setLibre(''); }} style={[st.amount, !libre && montant === m && { borderColor: C.orange, backgroundColor: C.card }]}>
                  <Text style={st.amountText}>{m.toLocaleString('fr-FR')}</Text>
                  <Text style={st.amountSub}>{m / PRIX_REPAS_SOLIDAIRE} repas</Text>
                </Pressable>
              ))}
            </View>
            <Field label="Ou montant libre (FCFA)" keyboardType="number-pad" value={libre} onChangeText={setLibre} placeholder="Ex. 15000" />
            <PaiementFlow
              montant={total}
              disabled={total < 500}
              creer={(mode, telephone) => api<{ reference: string; checkout_url: string | null }>('/cagnotte/contribuer', { body: { montant: total, mode_paiement: mode, telephone } })}
              onSucces={() => { void solde.reload(); void mvts.reload(); }}
              messageSucces="Merci ! Votre don a été ajouté à la cagnotte."
            />
          </>
        )}

        {onglet === 'demandes' && (
          <>
            <Notice icon="eye-off-outline">Liste anonymisée : seules les initiales des bénéficiaires sont visibles.</Notice>
            {demandes.data.length === 0 && <Empty text="Aucune demande pour le moment." />}
            {demandes.data.map((d) => (
              <View key={d.id} style={st.mvt}>
                <Ionicons name="person-circle-outline" size={26} color={C.mint} />
                <View style={{ flex: 1 }}>
                  <Text style={st.mvtTitle}>{d.beneficiaire}</Text>
                  <Text style={st.mvtDate} numberOfLines={1}>{d.prison}</Text>
                </View>
                <StatutPill statut={d.statut} />
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  hero: { backgroundColor: C.deep, borderRadius: 22, padding: 20, alignItems: 'center', borderWidth: 1.5, borderColor: C.mint },
  heroLabel: { color: C.soft, fontFamily: F.regular, fontSize: 13 },
  heroValue: { color: C.white, fontFamily: F.bold, fontSize: 32, marginVertical: 4 },
  heroBadge: { flexDirection: 'row', gap: 6, alignItems: 'center', backgroundColor: C.mint, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  heroBadgeText: { color: C.deep, fontFamily: F.bold, fontSize: 11 },
  tabs: { flexDirection: 'row', backgroundColor: C.deep, borderRadius: 14, padding: 4 },
  tab: { flex: 1, paddingVertical: 9, borderRadius: 11, alignItems: 'center' },
  tabText: { color: C.soft, fontFamily: F.semi, fontSize: 13 },
  mvt: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.deep, borderRadius: 14, padding: 12 },
  mvtTitle: { color: C.white, fontFamily: F.semi, fontSize: 13 },
  mvtDate: { color: C.soft, fontFamily: F.regular, fontSize: 11 },
  mvtMontant: { fontFamily: F.bold, fontSize: 14 },
  amount: { flex: 1, alignItems: 'center', paddingVertical: 14, borderRadius: 14, borderWidth: 1.5, borderColor: C.card, backgroundColor: C.deep },
  amountText: { color: C.white, fontFamily: F.bold, fontSize: 16 },
  amountSub: { color: C.soft, fontFamily: F.regular, fontSize: 10 },
});
