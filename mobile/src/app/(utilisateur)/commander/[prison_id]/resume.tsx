import { formatFCFA } from '@cassis/shared';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Btn, Card, Header, Notice, s } from '../../../../components/ui';
import { C, F } from '../../../../constants/theme';
import { RetourPrisons } from '../../../../components/RetourPrisons';
import { useCart } from '../../../../lib/cart';

export default function Resume() {
  const cart = useCart();
  if (!cart.prison || !cart.detenu) return <RetourPrisons />;
  const items = Object.values(cart.items);

  return (
    <View style={s.screen}>
      <Header title="Récapitulatif" subtitle="Étape 4 sur 5" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        <Card style={{ gap: 4 }}>
          <Text style={st.label}>Établissement</Text>
          <Text style={st.value}>{cart.prison.nom}</Text>
          <Text style={st.meta}>Livraison prévue vers {cart.prison.heure_livraison}</Text>
        </Card>
        <Card style={{ gap: 4 }}>
          <Text style={st.label}>Bénéficiaire</Text>
          <Text style={st.value}>{cart.detenu.nom}</Text>
          <Text style={st.meta}>Cellule {cart.detenu.numero_cellule || 'à confirmer par l\'établissement'}</Text>
        </Card>
        <Card style={{ gap: 10 }}>
          <Text style={st.label}>Articles</Text>
          {items.map(({ produit, quantite }) => (
            <View key={produit.id} style={st.line}>
              <Text style={st.lineText}>{quantite} × {produit.nom}</Text>
              <Text style={st.lineText}>{formatFCFA(produit.prix * quantite)}</Text>
            </View>
          ))}
          <View style={[st.line, st.total]}>
            <Text style={st.totalText}>Total</Text>
            <Text style={[st.totalText, { color: C.orange }]}>{formatFCFA(cart.total)}</Text>
          </View>
        </Card>
        <Notice icon="shield-checkmark-outline">Le montant reste bloqué jusqu'à ce que l'établissement confirme la remise. Prix vérifiés par nos serveurs au moment du paiement.</Notice>
        <Btn label="Modifier le panier" outline color={C.soft} onPress={() => router.back()} />
        <Btn label="Passer au paiement" icon="card" disabled={items.length === 0}
          onPress={() => router.push({ pathname: '/commander/[prison_id]/paiement', params: { prison_id: String(cart.prison!.id) } })} />
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  label: { color: C.soft, fontFamily: F.semi, fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.5 },
  value: { color: C.white, fontFamily: F.bold, fontSize: 15 },
  meta: { color: C.soft, fontFamily: F.regular, fontSize: 12 },
  line: { flexDirection: 'row', justifyContent: 'space-between' },
  lineText: { color: C.white, fontFamily: F.regular, fontSize: 13 },
  total: { borderTopWidth: 1, borderTopColor: C.card, paddingTop: 10 },
  totalText: { color: C.white, fontFamily: F.bold, fontSize: 16 },
});
