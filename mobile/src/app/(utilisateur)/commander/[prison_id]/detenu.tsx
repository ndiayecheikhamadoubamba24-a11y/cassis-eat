import type { Detenu, RegimeType } from '@cassis/shared';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { api } from '../../../../api/client';
import { Btn, Field, Header, Notice, s } from '../../../../components/ui';
import { C, F } from '../../../../constants/theme';
import { RetourPrisons } from '../../../../components/RetourPrisons';
import { useCart } from '../../../../lib/cart';

export default function DetenuScreen() {
  const cart = useCart();
  const prison = cart.prison;
  const [q, setQ] = useState('');
  const [res, setRes] = useState<Detenu[]>([]);
  const [nouveau, setNouveau] = useState(false);
  const [form, setForm] = useState({ nom: '', numero_cellule: '', regime_alimentaire: 'normal' as RegimeType });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!prison || q.trim().length < 2) { setRes([]); return; }
    const t = setTimeout(() => {
      api<Detenu[]>(`/detenus?prison_id=${prison.id}&q=${encodeURIComponent(q.trim())}`).then(setRes).catch((e) => setError(e.message));
    }, 200);
    return () => clearTimeout(t);
  }, [q, prison]);

  if (!prison) return <RetourPrisons />;

  const suivant = () => router.push({ pathname: '/commander/[prison_id]/produits', params: { prison_id: String(prison.id) } });

  return (
    <View style={s.screen}>
      <Header title="Votre proche" subtitle={`Étape 2 sur 5 · ${prison.nom}`} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
        {!nouveau ? (
          <>
            <Field label="Rechercher par nom ou cellule" placeholder="Ex. Ndiaye" value={q} onChangeText={setQ} autoFocus />
            {error && <Notice tone="error">{error}</Notice>}
            {res.map((d) => (
              <Pressable key={d.id} onPress={() => { cart.setDetenu(d); suivant(); }} style={st.row} disabled={d.statut_verification === 'introuvable'}>
                <Ionicons name="person-circle" size={34} color={d.statut_verification === 'verifie' ? C.mint : C.soft} />
                <View style={{ flex: 1 }}>
                  <Text style={st.nom}>{d.nom}</Text>
                  <Text style={st.meta}>Cellule {d.numero_cellule || '—'} · {d.statut_verification === 'verifie' ? 'vérifié' : d.statut_verification === 'introuvable' ? 'introuvable' : 'en vérification'}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={C.soft} />
              </Pressable>
            ))}
            {q.trim().length >= 2 && res.length === 0 && <Text style={[s.body, { textAlign: 'center' }]}>Aucun détenu trouvé avec ce nom.</Text>}
            <Btn label="Mon proche n'est pas dans la liste" icon="person-add-outline" outline color={C.mint} onPress={() => { setNouveau(true); setForm({ ...form, nom: q }); }} />
          </>
        ) : (
          <>
            <Field label="Nom complet" value={form.nom} onChangeText={(nom) => setForm({ ...form, nom })} autoCapitalize="words" />
            <Field label="Numéro de cellule (si connu)" value={form.numero_cellule} onChangeText={(numero_cellule) => setForm({ ...form, numero_cellule })} />
            <Text style={st.label}>Régime alimentaire</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 6 }}>
              {(['normal', 'diabetique', 'autre'] as const).map((r) => (
                <Pressable key={r} onPress={() => setForm({ ...form, regime_alimentaire: r })} style={[st.chip, form.regime_alimentaire === r && { backgroundColor: C.orange, borderColor: C.orange }]}>
                  <Text style={st.chipText}>{r === 'normal' ? 'Normal' : r === 'diabetique' ? 'Diabétique' : 'Autre'}</Text>
                </Pressable>
              ))}
            </View>
            <Notice icon="shield-checkmark-outline">L'établissement vérifiera l'identité de votre proche avant la remise. Le régime alimentaire reste confidentiel.</Notice>
            <Btn label="Continuer" onPress={() => { cart.setDetenu({ ...form }); suivant(); }} disabled={form.nom.trim().length < 3} />
            <Btn label="Revenir à la recherche" outline color={C.soft} onPress={() => setNouveau(false)} />
          </>
        )}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.deep, borderRadius: 14, padding: 12 },
  nom: { color: C.white, fontFamily: F.semi, fontSize: 14 },
  meta: { color: C.soft, fontFamily: F.regular, fontSize: 11.5 },
  label: { color: C.soft, fontFamily: F.semi, fontSize: 12 },
  chip: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: C.card, backgroundColor: C.deep },
  chipText: { color: C.white, fontFamily: F.semi, fontSize: 12 },
});
