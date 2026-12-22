import { formatFCFA, type Commande } from '@cassis/shared';
import { router } from 'expo-router';
import { useRef } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { api } from '../../../../api/client';
import { PaiementFlow } from '../../../../components/PaiementFlow';
import { Header, s } from '../../../../components/ui';
import { C, F } from '../../../../constants/theme';
import { RetourPrisons } from '../../../../components/RetourPrisons';
import { useCart } from '../../../../lib/cart';

export default function Paiement() {
  const cart = useCart();
  const commandeRef = useRef<Commande | null>(null);
  if (!cart.prison || !cart.detenu) return <RetourPrisons />;

  const creer = async (mode: string, telephone: string | null) => {
    const res = await api<{ commande: Commande; paiement: { reference: string; checkout_url: string | null } }>('/commandes', {
      body: {
        prison_id: cart.prison!.id,
        ...(cart.detenu!.id ? { detenu_id: cart.detenu!.id } : { detenu: { nom: cart.detenu!.nom, numero_cellule: cart.detenu!.numero_cellule, regime_alimentaire: cart.detenu!.regime_alimentaire } }),
        lignes: Object.values(cart.items).map((i) => ({ produit_id: i.produit.id, quantite: i.quantite })),
        mode_paiement: mode,
        telephone_paiement: telephone,
      },
    });
    commandeRef.current = res.commande;
    return res.paiement;
  };

  return (
    <View style={s.screen}>
      <Header title="Paiement" subtitle="Étape 5 sur 5" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
        <View style={st.total}>
          <Text style={st.totalLabel}>Montant à payer</Text>
          <Text style={st.totalValue}>{formatFCFA(cart.total)}</Text>
        </View>
        <PaiementFlow
          montant={cart.total}
          creer={creer}
          messageSucces="Paiement confirmé !"
          onSucces={() => {
            const c = commandeRef.current!;
            // Le panier est vidé par l'écran de confirmation, une fois celui-ci affiché
            router.push({ pathname: '/commander/[prison_id]/confirmation', params: { prison_id: String(c.prison_id), reference: c.reference, montant: String(c.montant_total) } });
          }}
        />
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  total: { backgroundColor: C.deep, borderRadius: 18, padding: 18, alignItems: 'center', borderWidth: 1, borderColor: C.orange + '66' },
  totalLabel: { color: C.soft, fontFamily: F.regular, fontSize: 13 },
  totalValue: { color: C.white, fontFamily: F.bold, fontSize: 28 },
});
