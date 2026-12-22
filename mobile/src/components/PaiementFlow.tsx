import { formatFCFA, type ModePaiement } from '@cassis/shared';
import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { useEffect, useRef, useState } from 'react';
import * as WebBrowser from 'expo-web-browser';
import { Alert, Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import { api } from '../api/client';
import { C, F } from '../constants/theme';
import { MOYENS, PaymentPicker } from './PaymentPicker';
import { Btn, Notice } from './ui';

type Mode = Exclude<ModePaiement, 'cagnotte'>;
interface Paiement { reference: string; checkout_url: string | null; prestataire?: 'wave' | 'paydunya' | 'simulation' }

/** Adresse de retour dans l'application (doit correspondre à PAIEMENT_APP_RETURN_URL côté API). */
const RETOUR_APP = 'delicecarceral://paiement';

/**
 * Tunnel de paiement générique : choix du moyen → création côté serveur → ouverture de la page
 * de paiement (Wave, PayDunya ou page de test) → retour dans l'app → confirmation vérifiée par l'API.
 */
export function PaiementFlow({ montant, creer, onSucces, messageSucces, disabled, moyens }: {
  montant: number; disabled?: boolean; moyens?: Mode[]; messageSucces: string;
  creer: (mode: Mode, telephone: string | null) => Promise<Paiement>;
  onSucces: (ref: string) => void;
}) {
  const [mode, setMode] = useState<Mode | null>(null);
  const [paiement, setPaiement] = useState<Paiement | null>(null);
  const [etat, setEtat] = useState<'saisie' | 'attente' | 'reussi' | 'echoue'>('saisie');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const spin = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(1)).current;

  const label = MOYENS.find((m) => m.id === mode)?.label ?? '';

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
      const p = await creer(mode, null);
      setPaiement(p);
      setEtat('attente');
      await ouvrir(p);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  /** Ouvre la page de paiement ; au retour dans l'app, le statut est revérifié tout de suite. */
  const ouvrir = async (p: Paiement) => {
    if (!p.checkout_url) return;
    try {
      if (Platform.OS === 'web') {
        // Version web : la page de paiement s'ouvre dans un nouvel onglet, l'app reste ouverte et se met à jour
        window.open(p.checkout_url, '_blank', 'noopener');
      } else if (p.prestataire === 'wave') {
        // Wave exige le navigateur du téléphone (pas une vue intégrée) pour basculer vers l'app Wave
        await Linking.openURL(p.checkout_url);
      } else {
        await WebBrowser.openAuthSessionAsync(p.checkout_url, RETOUR_APP);
        await verifier(false, p);
      }
    } catch {
      Alert.alert('Paiement', "Impossible d'ouvrir la page de paiement. Réessayez.");
    }
  };

  const verifier = async (manuel: boolean, p: Paiement | null = paiement) => {
    if (!p) return;
    try {
      const r = await api<{ statut: string }>(`/paiements/${p.reference}`);
      if (r.statut === 'reussi') { setEtat('reussi'); onSucces(p.reference); }
      else if (r.statut === 'echoue') setEtat('echoue');
      else if (manuel) Alert.alert('Paiement', 'Nous attendons encore la confirmation de votre opérateur.');
    } catch {}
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
          {etat === 'attente' ? `Finalisez le paiement de ${formatFCFA(montant)} par ${label} sur la page qui s'est ouverte. Cet écran se met à jour automatiquement.` : 'Aucun montant n\'a été débité. Vous pouvez réessayer.'}
        </Text>
        <Text style={st.ref}>Réf. {paiement?.reference}</Text>
        {etat === 'attente' && <Btn label="J'ai payé — vérifier" icon="refresh" color={C.card} onPress={() => verifier(true)} style={{ alignSelf: 'stretch' }} />}
        {etat === 'attente' && paiement?.checkout_url && <Btn label="Rouvrir la page de paiement" outline color={C.mint} onPress={() => paiement && ouvrir(paiement)} style={{ alignSelf: 'stretch' }} />}
        {etat === 'echoue' && <Btn label="Réessayer" onPress={() => { setEtat('saisie'); setPaiement(null); }} style={{ alignSelf: 'stretch' }} />}
        {error && <Notice tone="error">{error}</Notice>}
      </View>
    );
  }

  return (
    <View style={{ gap: 12 }}>
      <PaymentPicker value={mode} onChange={setMode} only={moyens} />
      {mode && <Notice icon="lock-closed-outline">{mode === 'wave' ? "Vous serez redirigé vers Wave pour valider le paiement." : mode === 'carte' ? 'Vous serez redirigé vers une page de paiement sécurisée pour saisir votre carte.' : `Vous serez redirigé vers une page de paiement sécurisée pour saisir votre numéro ${label}.`}</Notice>}
      {error && <Notice tone="error" icon="alert-circle-outline">{error}</Notice>}
      <Btn label={`Payer ${formatFCFA(montant)}`} icon="lock-closed" onPress={lancer} loading={busy}
        disabled={disabled || !mode} />
    </View>
  );
}

const st = StyleSheet.create({
  wait: { alignItems: 'center', gap: 12, backgroundColor: C.deep, borderRadius: 18, padding: 20 },
  waitTitle: { color: C.white, fontFamily: F.bold, fontSize: 16 },
  waitText: { color: C.soft, fontFamily: F.regular, fontSize: 13, textAlign: 'center', lineHeight: 19 },
  ref: { color: C.mint, fontFamily: F.semi, fontSize: 11 },
});
