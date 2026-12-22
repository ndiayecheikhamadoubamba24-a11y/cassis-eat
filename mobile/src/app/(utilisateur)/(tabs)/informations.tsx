import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { useState } from 'react';
import { LayoutAnimation, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Btn, Header, Notice, s } from '../../../components/ui';
import { C, F } from '../../../constants/theme';
import { TAB_BAR_SPACE } from './_layout';

const FAQ: [string, string][] = [
  ['Comment fonctionne Cassis Eats ?', "Vous choisissez l'établissement, identifiez votre proche, sélectionnez repas et produits puis payez. Notre traiteur prépare la commande, un livreur la dépose à l'établissement et le personnel la remet en cellule."],
  ['Quels sont les horaires ?', "Les commandes sont acceptées jusqu'à l'heure limite de chaque établissement (19h à Dakar, 18h30 à Thiès, 18h à Saint-Louis et Kaolack). La livraison a lieu une heure plus tard."],
  ['Quels produits sont autorisés ?', 'Uniquement les produits du catalogue, validés avec les établissements : repas cuisinés, eau et boissons scellées, kits d\'hygiène. Les régimes diabétiques sont signalés.'],
  ['Comment fonctionne la cagnotte solidaire ?', "Les dons financent des repas à 2 500 FCFA pour des détenus isolés. Chaque demande est vérifiée par l'établissement puis financée par notre équipe comptable, dans l'ordre d'arrivée."],
  ['Mon paiement est-il sécurisé ?', "Votre paiement reste bloqué (séquestre) jusqu'à ce que l'établissement confirme la remise du repas. En cas d'impossibilité de livrer, la commande est remboursée."],
  ['Que se passe-t-il si mon proche est introuvable ?', "L'établissement vérifie chaque détenu. S'il n'est pas trouvé, la commande est annulée et remboursée."],
];

export default function Informations() {
  const [ouvert, setOuvert] = useState<number | null>(0);
  return (
    <View style={s.screen}>
      <Header title="Informations" subtitle="Questions fréquentes et contact" back={false} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: TAB_BAR_SPACE, gap: 10 }}>
        {FAQ.map(([q, r], i) => (
          <Pressable key={q} onPress={() => { LayoutAnimation.easeInEaseOut(); setOuvert(ouvert === i ? null : i); }} style={st.item}>
            <View style={st.q}>
              <Text style={st.qText}>{q}</Text>
              <Ionicons name={ouvert === i ? 'chevron-up' : 'chevron-down'} size={18} color={C.mint} />
            </View>
            {ouvert === i && <Text style={[s.body, { marginTop: 8 }]}>{r}</Text>}
          </Pressable>
        ))}
        <Text style={[s.h2, { marginTop: 12 }]}>Nous contacter</Text>
        <Btn label="+221 33 800 00 00" icon="call" color={C.card} onPress={() => Linking.openURL('tel:+221338000000')} />
        <Btn label="contact@delicecarceral.org" icon="mail" color={C.card} onPress={() => Linking.openURL('mailto:contact@delicecarceral.org')} />
        <Notice icon="alert-circle-outline" tone="warn">Rappel : aucun objet, argent ou message ne peut être joint aux colis. Les contrôles de sécurité de l'établissement s'appliquent à chaque livraison.</Notice>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  item: { backgroundColor: C.deep, borderRadius: 14, padding: 14 },
  q: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  qText: { flex: 1, color: C.white, fontFamily: F.semi, fontSize: 14 },
});
