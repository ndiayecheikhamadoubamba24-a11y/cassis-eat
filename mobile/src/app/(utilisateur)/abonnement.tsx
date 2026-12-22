import { formatFCFA, PRIX_REPAS_ABONNEMENT, PRIX_REPAS_SOLIDAIRE, prixAbonnement, type Abonnement, type Detenu, type FormuleAbonnement, type Prison } from '@cassis/shared';
import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { api } from '../../api/client';
import { PaiementFlow } from '../../components/PaiementFlow';
import { Card, Field, Header, Notice, s, StatutPill } from '../../components/ui';
import { FALLBACK_PRISONS } from '../../constants/fallbackData';
import { C, F } from '../../constants/theme';
import { useData } from '../../lib/useData';

const FORMULES: { id: FormuleAbonnement; titre: string; jours: number; tag?: string }[] = [
  { id: 'mensuel_30d', titre: '1 mois', jours: 30, tag: '🔥 Plus populaire' },
  { id: 'quinzaine_15d', titre: '15 jours', jours: 15 },
  { id: 'hebdo_7d', titre: '7 jours', jours: 7 },
  { id: 'custom', titre: 'Sur mesure', jours: 0, tag: '⚡ Sur mesure' },
];

export default function AbonnementScreen() {
  const [type, setType] = useState<'detenu' | 'cagnotte_solidaire'>('detenu');
  const [formule, setFormule] = useState<FormuleAbonnement>('mensuel_30d');
  const [joursLibres, setJoursLibres] = useState('10');
  const prisons = useData<Prison[]>('/prisons', FALLBACK_PRISONS);
  const [prisonId, setPrisonId] = useState<number | null>(null);
  const [q, setQ] = useState('');
  const [res, setRes] = useState<Detenu[]>([]);
  const [detenu, setDetenu] = useState<Detenu | null>(null);
  const [actifs, setActifs] = useState<Abonnement[]>([]);

  const charger = useCallback(() => api<Abonnement[]>('/abonnements').then(setActifs).catch(() => {}), []);
  useEffect(() => { void charger(); }, [charger]);

  useEffect(() => {
    if (!prisonId || q.trim().length < 2) { setRes([]); return; }
    const t = setTimeout(() => api<Detenu[]>(`/detenus?prison_id=${prisonId}&q=${encodeURIComponent(q.trim())}`).then(setRes).catch(() => {}), 200);
    return () => clearTimeout(t);
  }, [q, prisonId]);

  const jours = formule === 'custom' ? Math.max(0, Math.min(90, Number(joursLibres) || 0)) : FORMULES.find((f) => f.id === formule)!.jours;
  const prix = prixAbonnement(jours);
  const economie = jours * PRIX_REPAS_SOLIDAIRE - prix;
  const pret = jours > 0 && (type === 'cagnotte_solidaire' || !!detenu);

  return (
    <View style={s.screen}>
      <Header title="Abonnement repas" subtitle="Un repas chaque jour, payé une seule fois" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
        <View style={st.tabs}>
          {([['detenu', 'Pour un proche'], ['cagnotte_solidaire', 'Parrainage solidaire']] as const).map(([id, l]) => (
            <Pressable key={id} onPress={() => setType(id)} style={[st.tab, type === id && { backgroundColor: C.orange }]}>
              <Text style={[st.tabText, type === id && { color: C.white }]}>{l}</Text>
            </Pressable>
          ))}
        </View>

        <View style={{ gap: 10 }}>
          {FORMULES.map((f) => {
            const j = f.id === 'custom' ? jours : f.jours;
            const active = formule === f.id;
            return (
              <Pressable key={f.id} onPress={() => setFormule(f.id)} style={[st.formule, active && { borderColor: C.orange, backgroundColor: C.card }]}>
                <View style={{ flex: 1 }}>
                  <Text style={st.fTitre}>{f.titre}{f.id !== 'custom' && ` · ${f.jours} repas`}</Text>
                  <Text style={st.fMeta}>{f.id === 'custom' ? `${formatFCFA(PRIX_REPAS_ABONNEMENT)}/repas au-delà de 3 jours` : `${formatFCFA(PRIX_REPAS_ABONNEMENT)} / repas`}</Text>
                  {f.tag && <Text style={st.tag}>{f.tag}</Text>}
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={st.fPrix}>{formatFCFA(prixAbonnement(j))}</Text>
                  {j * PRIX_REPAS_SOLIDAIRE - prixAbonnement(j) > 0 && <Text style={st.eco}>−{formatFCFA(j * PRIX_REPAS_SOLIDAIRE - prixAbonnement(j))}</Text>}
                </View>
              </Pressable>
            );
          })}
        </View>
        {formule === 'custom' && <Field label="Nombre de jours (1 à 90)" keyboardType="number-pad" value={joursLibres} onChangeText={setJoursLibres} />}

        {type === 'detenu' ? (
          <Card style={{ gap: 8 }}>
            <Text style={s.h2}>Bénéficiaire</Text>
            {detenu ? (
              <Pressable onPress={() => setDetenu(null)} style={st.choisi}>
                <Ionicons name="person-circle" size={28} color={C.mint} />
                <Text style={[st.fTitre, { flex: 1 }]}>{detenu.nom} · {detenu.numero_cellule}</Text>
                <Ionicons name="close" size={18} color={C.soft} />
              </Pressable>
            ) : (
              <>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                  {prisons.data.map((p) => (
                    <Pressable key={p.id} onPress={() => setPrisonId(p.id)} style={[st.chip, prisonId === p.id && { backgroundColor: C.orange, borderColor: C.orange }]}>
                      <Text style={st.chipText}>{p.ville} · {p.nom.replace(/Maison d'Arrêt( et de Correction)?( des Femmes)? de /, '')}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
                {prisonId && <Field placeholder="Nom du détenu" value={q} onChangeText={setQ} />}
                {res.map((d) => (
                  <Pressable key={d.id} onPress={() => setDetenu(d)} style={st.choisi}>
                    <Ionicons name="person-outline" size={20} color={C.mint} /><Text style={st.fTitre}>{d.nom} · {d.numero_cellule || '—'}</Text>
                  </Pressable>
                ))}
                <Text style={st.fMeta}>Votre proche doit déjà être enregistré (une première commande suffit).</Text>
              </>
            )}
          </Card>
        ) : (
          <Notice icon="heart">Vos repas seront attribués par la cagnotte à des détenus isolés, vérifiés par les établissements.</Notice>
        )}

        <View style={st.recap}>
          <Text style={st.fMeta}>{jours} repas · économie {formatFCFA(Math.max(0, economie))}</Text>
          <Text style={st.recapPrix}>{formatFCFA(prix)}</Text>
        </View>

        <PaiementFlow
          montant={prix}
          disabled={!pret}
          moyens={['wave', 'orange_money']}
          messageSucces="Abonnement activé ! Le premier repas sera livré ce soir."
          creer={async (mode, telephone) => {
            const r = await api<{ paiement: { reference: string; checkout_url: string | null } }>('/abonnements', {
              body: { type_abonnement: type, formule, jours: formule === 'custom' ? jours : undefined, detenu_id: detenu?.id, mode_paiement: mode, telephone },
            });
            return r.paiement;
          }}
          onSucces={() => void charger()}
        />

        {actifs.length > 0 && (
          <>
            <Text style={[s.h2, { marginTop: 8 }]}>Mes abonnements</Text>
            {actifs.map((a) => (
              <Card key={a.id} style={{ gap: 6 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={st.fTitre}>{a.type_abonnement === 'detenu' ? 'Pour un proche' : 'Parrainage'} · {a.nombre_repas_total} repas</Text>
                  <StatutPill statut={a.statut} />
                </View>
                <View style={st.progress}><View style={[st.progressFill, { width: `${(a.repas_livres_count / a.nombre_repas_total) * 100}%` }]} /></View>
                <Text style={st.fMeta}>{a.repas_livres_count}/{a.nombre_repas_total} repas livrés · jusqu'au {new Date(a.date_fin).toLocaleDateString('fr-FR')}</Text>
              </Card>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  tabs: { flexDirection: 'row', backgroundColor: C.deep, borderRadius: 14, padding: 4 },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 11, alignItems: 'center' },
  tabText: { color: C.soft, fontFamily: F.semi, fontSize: 13 },
  formule: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 16, borderWidth: 1.5, borderColor: C.card, backgroundColor: C.deep },
  fTitre: { color: C.white, fontFamily: F.semi, fontSize: 14 },
  fMeta: { color: C.soft, fontFamily: F.regular, fontSize: 11.5 },
  tag: { color: C.gold, fontFamily: F.bold, fontSize: 10, marginTop: 4 },
  fPrix: { color: C.white, fontFamily: F.bold, fontSize: 15 },
  eco: { color: C.mint, fontFamily: F.bold, fontSize: 10.5 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, borderWidth: 1, borderColor: C.card },
  chipText: { color: C.white, fontFamily: F.regular, fontSize: 11.5 },
  choisi: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 12, backgroundColor: C.card },
  recap: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  recapPrix: { color: C.orange, fontFamily: F.bold, fontSize: 22 },
  progress: { height: 6, borderRadius: 3, backgroundColor: C.card, overflow: 'hidden' },
  progressFill: { height: 6, backgroundColor: C.mint },
});
