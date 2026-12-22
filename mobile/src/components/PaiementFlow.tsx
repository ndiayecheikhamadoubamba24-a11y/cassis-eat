import { formatFCFA, type ModePaiement } from '@cassis/shared';
import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { useEffect, useRef, useState } from 'react';
import { Alert, Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { api } from '../api/client';
import { C, F } from '../constants/theme';
import { MOYENS, PaymentPicker } from './PaymentPicker';
import { Btn, Field, Notice } from './ui';

type Mode = Exclude<ModePaiement, 'cagnotte'>;
interface Paiement { reference: string; checkout_url: string | null }

/**
 * Tunnel de paiement générique : choix du moyen → création côté serveur → ouverture Wave
 * → attente de la confirmation (webhook prestataire) par interrogation régulière.
 */
export function PaiementFlow({ montant, creer, onSucces, messageSucces, disabled, moyens }: {
  montant: number; disabled?: boolean; moyens?: Mode[]; messageSucces: string;
  creer: (mode: Mode, telephone: string | null) => Promise<Paiement>;
  onSucces: (ref: string) => void;
}) {
  const [mode, setMode] = useState<Mode | null>(null);
  const [tel, setTel] = useState('');
  const [paiement, setPaiement] = useState<Paiement | null>(null);
  const [etat, setEtat] = useState<'saisie' | 'attente' | 'reussi' | 'echoue'>('saisie');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const spin = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(1)).current;

  const besoinTel = MOYENS.find((m) => m.id === mode)?.tel ?? false;

  useEffect(() => {
    if (etat !== 'attente') return;
    const a = Animated.parallel([
      Animated.loop(Animated.timing(spin, { toValue: 1, duration: 1200, easing: Easing.linear, useNativeDriver: true })),
      Animated.loop(Animated.sequence([
        Animated.timing(pulse, { toValue: 1.12, duration: 600, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 600, useNativeDriver: true }),
      ])),
    ]);
    a.start();
    const timer = setInterval(() => void verifier(false), 4000);
    return () => { a.stop(); clearInterval(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [etat]);

  const lancer = async () => {
    if (!mode) return;
    setBusy(true);
    setError(null);
    try {
      const p = await creer(mode, besoinTel ? tel : null);
      setPaiement(p);
      setEtat('attente');
      if (p.checkout_url) {
        const ok = await Linking.openURL(p.checkout_url).then(() => true).catch(() => false);
        if (!ok) Alert.alert('Wave', "Impossible d'ouvrir Wave. Installez l'application Wave puis réessayez.");
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const verifier = async (manuel: boolean) => {
    if (!paiement) return;
    try {
      const r = await api<{ statut: string }>(`/paiements/${paiement.reference}`);
      if (r.statut === 'reussi') { setEtat('reussi'); onSucces(paiement.reference); }
      else if (r.statut === 'echoue') setEtat('echoue');
      else if (manuel) Alert.alert('Paiement', 'Nous attendons encore la confirmation de votre opérateur.');
    } catch {}
  };

  const simuler = async () => {
    if (!paiement) return;
    try {
      await api(`/paiements/${paiement.reference}/simuler`, { method: 'POST' });
      await verifier(false);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  if (etat === 'reussi') {
    return <Notice icon="checkmark-circle">{messageSucces}</Notice>;
  }

  if (etat === 'attente' || etat === 'echoue') {
    const rot = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
    return (
      <View style={st.wait}>
        {etat === 'attente' ? (
          <Animated.View style={{ transform: [{ rotate: rot }, { scale: pulse }] }}>
            <Ionicons name="sync" size={46} color={C.mint} />
          </Animated.View>
        ) : <Ionicons name="close-circle" size={46} color={C.error} />}
        <Text style={st.waitTitle}>{etat === 'attente' ? 'En attente de confirmation…' : 'Paiement refusé'}</Text>
        <Text style={st.waitText}>
          {etat === 'attente' ? `Validez le paiement de ${formatFCFA(montant)} dans votre application ${MOYENS.find((m) => m.id === mode)?.label}. Cet écran se met à jour automatiquement.` : 'Aucun montant n\'a été débité. Vous pouvez réessayer.'}
        </Text>
        <Text style={st.ref}>Réf. {paiement?.reference}</Text>
        {etat === 'attente' && <Btn label="J'ai payé — vérifier" icon="refresh" color={C.card} onPress={() => verifier(true)} style={{ alignSelf: 'stretch' }} />}
        {etat === 'attente' && paiement?.checkout_url && <Btn label="Rouvrir Wave" color={C.wave} onPress={() => Linking.openURL(paiement.checkout_url!)} style={{ alignSelf: 'stretch' }} />}
        {__DEV__ && etat === 'attente' && <Btn label="[Dev] Simuler la confirmation" outline color={C.gold} onPress={simuler} style={{ alignSelf: 'stretch' }} />}
        {etat === 'echoue' && <Btn label="Réessayer" onPress={() => { setEtat('saisie'); setPaiement(null); }} style={{ alignSelf: 'stretch' }} />}
        {error && <Notice tone="error">{error}</Notice>}
      </View>
    );
  }

  return (
    <View style={{ gap: 12 }}>
      <PaymentPicker value={mode} onChange={setMode} only={moyens} />
      {besoinTel && <Field label="Numéro mobile money" keyboardType="phone-pad" value={tel} onChangeText={setTel} placeholder="77 123 45 67" />}
      {mode === 'carte' && <Notice tone="warn" icon="card-outline">Le paiement par carte sera disponible prochainement.</Notice>}
      {error && <Notice tone="error" icon="alert-circle-outline">{error}</Notice>}
      <Btn label={`Payer ${formatFCFA(montant)}`} icon="lock-closed" onPress={lancer} loading={busy}
        disabled={disabled || !mode || mode === 'carte' || (besoinTel && tel.replace(/\D/g, '').length < 9)} />
    </View>
  );
}

const st = StyleSheet.create({
  wait: { alignItems: 'center', gap: 12, backgroundColor: C.deep, borderRadius: 18, padding: 20 },
  waitTitle: { color: C.white, fontFamily: F.bold, fontSize: 16 },
  waitText: { color: C.soft, fontFamily: F.regular, fontSize: 13, textAlign: 'center', lineHeight: 19 },
  ref: { color: C.mint, fontFamily: F.semi, fontSize: 11 },
});
