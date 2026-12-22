import { formatFCFA } from '@cassis/shared';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Btn, Notice, s } from '../../../../components/ui';
import { C, F } from '../../../../constants/theme';
import { useCart } from '../../../../lib/cart';

export default function Confirmation() {
  const { reference, montant } = useLocalSearchParams<{ reference: string; montant: string }>();
  const { reset } = useCart();
  // Commande payée : on vide le panier et on ferme tout le tunnel de commande en quittant
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { reset(); }, []); // une seule fois (reset change à chaque modification du panier)
  const quitter = (vers: '/commandes' | '/accueil') => {
    if (router.canDismiss()) router.dismissAll();
    router.navigate(vers);
  };
  return (
    <View style={[s.screen, { justifyContent: 'center', padding: 24, gap: 16 }]}>
      <View style={st.icon}><Ionicons name="checkmark" size={56} color={C.white} /></View>
      <Text style={st.title}>Commande confirmée</Text>
      <Text style={[s.body, { textAlign: 'center' }]}>Merci. Votre proche recevra sa commande ce soir, après vérification par l'établissement.</Text>
      <View style={st.receipt}>
        <Text style={st.label}>Numéro de reçu</Text>
        <Text style={st.ref}>{reference}</Text>
        <Text style={st.label}>Montant</Text>
        <Text style={st.ref}>{formatFCFA(Number(montant))}</Text>
      </View>
      <Notice icon="notifications-outline">Suivez chaque étape (préparée, en livraison, livrée) dans l'onglet Panier.</Notice>
      <Btn label="Suivre ma commande" icon="cart" onPress={() => quitter('/commandes')} />
      <Btn label="Retour à l'accueil" outline color={C.soft} onPress={() => quitter('/accueil')} />
    </View>
  );
}

const st = StyleSheet.create({
  icon: { alignSelf: 'center', width: 96, height: 96, borderRadius: 48, backgroundColor: C.success, alignItems: 'center', justifyContent: 'center' },
  title: { color: C.white, fontFamily: F.bold, fontSize: 24, textAlign: 'center' },
  receipt: { backgroundColor: C.deep, borderRadius: 18, padding: 16, gap: 2 },
  label: { color: C.soft, fontFamily: F.regular, fontSize: 11 },
  ref: { color: C.white, fontFamily: F.bold, fontSize: 17, marginBottom: 6 },
});
