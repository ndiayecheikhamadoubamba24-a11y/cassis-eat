import { formatFCFA, PRIX_REPAS_SOLIDAIRE, type CagnotteSolde, type Prison } from '@cassis/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { api } from '../api/client';
import { FALLBACK_PRISONS } from '../constants/fallbackData';
import { C, F } from '../constants/theme';
import { useData } from '../lib/useData';
import { Btn, Field, Header, Notice, s } from './ui';

export function SolidaireForm({ origine }: { origine: 'demande' | 'signalement' }) {
  const prisons = useData<Prison[]>('/prisons', FALLBACK_PRISONS);
  const solde = useData<CagnotteSolde | null>('/cagnotte/solde', null);
  const [prisonId, setPrisonId] = useState<number | null>(null);
  const [form, setForm] = useState({ nom: '', numero_cellule: '', motif: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  const insuffisant = origine === 'demande' && solde.data !== null && solde.data.solde < PRIX_REPAS_SOLIDAIRE;

  const envoyer = async () => {
    setBusy(true);
    setError(null);
    try {
      await api('/demandes-solidaires', { body: { prison_id: prisonId, nom: form.nom.trim(), numero_cellule: form.numero_cellule, motif: form.motif.trim(), origine } });
      setOk(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const titre = origine === 'demande' ? 'Demander un repas' : 'Signaler un détenu isolé';

  if (ok) {
    return (
      <View style={s.screen}>
        <Header title={titre} />
        <View style={{ padding: 16, gap: 14 }}>
          <Notice icon="checkmark-circle">Demande enregistrée. L'établissement va vérifier la situation, puis notre équipe financera le repas depuis la cagnotte.</Notice>
          <Btn label="Retour à l'accueil" onPress={() => router.replace('/accueil')} />
        </View>
      </View>
    );
  }

  return (
    <View style={s.screen}>
      <Header title={titre} subtitle={`Repas solidaire de ${formatFCFA(PRIX_REPAS_SOLIDAIRE)} financé par la cagnotte`} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 6 }} keyboardShouldPersistTaps="handled">
        {insuffisant && <View style={{ marginBottom: 10 }}><Notice tone="warn" icon="alert-circle-outline">La cagnotte ne permet pas de financer un nouveau repas pour l'instant. Votre demande sera mise en attente.</Notice></View>}
        <Text style={st.label}>Établissement</Text>
        <View style={{ gap: 6, marginBottom: 12 }}>
          {prisons.data.map((p) => (
            <Pressable key={p.id} onPress={() => setPrisonId(p.id)} style={[st.prison, prisonId === p.id && { borderColor: C.orange, backgroundColor: C.card }]}>
              <Text style={st.prisonText}>{p.nom}</Text>
            </Pressable>
          ))}
        </View>
        <Field label="Nom du détenu" value={form.nom} onChangeText={(nom) => setForm({ ...form, nom })} autoCapitalize="words" />
        <Field label="Cellule (si connue)" value={form.numero_cellule} onChangeText={(numero_cellule) => setForm({ ...form, numero_cellule })} />
        <Field label={origine === 'demande' ? 'Pourquoi demandez-vous ce repas ?' : 'Motif de vulnérabilité'} multiline value={form.motif} onChangeText={(motif) => setForm({ ...form, motif })}
          placeholder={origine === 'demande' ? 'Situation de la personne…' : 'Sans famille, aucune visite, malade…'} />
        <Notice icon="eye-off-outline">Une seule demande par jour. Le nom du bénéficiaire n'est jamais affiché publiquement (initiales uniquement).</Notice>
        {error && <View style={{ marginTop: 10 }}><Notice tone="error" icon="alert-circle-outline">{error}</Notice></View>}
        <Btn label="Envoyer la demande" icon="send" style={{ marginTop: 14 }} onPress={envoyer} loading={busy}
          disabled={!prisonId || form.nom.trim().length < 3 || form.motif.trim().length < 10} />
        {origine === 'demande' && <Btn label="Signaler plutôt un détenu isolé" outline color={C.mint} style={{ marginTop: 8 }} onPress={() => router.replace('/signaler-solidaire')} />}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  label: { color: C.soft, fontFamily: F.semi, fontSize: 12, marginBottom: 6 },
  prison: { padding: 11, borderRadius: 12, borderWidth: 1.5, borderColor: C.card, backgroundColor: C.deep },
  prisonText: { color: C.white, fontFamily: F.regular, fontSize: 13 },
});
