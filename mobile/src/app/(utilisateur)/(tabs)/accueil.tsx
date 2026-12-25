import { BRAND, commandeOuverte, formatFCFA, PRIX_REPAS_SOLIDAIRE, type CagnotteSolde, type Prison, type Produit } from '@cassis/shared';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn, Logo, Notice, s } from '../../../components/ui';
import { FALLBACK_PRISONS, FALLBACK_PRODUITS } from '../../../constants/fallbackData';
import { C, F } from '../../../constants/theme';
import { useCart } from '../../../lib/cart';
import { useSession } from '../../../lib/session';
import { useData } from '../../../lib/useData';
import { TAB_BAR_SPACE } from './_layout';
import { Plat3D } from '../../../components/three/Plat3D';

const FILTRES = [['tous', 'Tous'], ['repas', 'Repas'], ['boisson', 'Boissons'], ['hygiene', 'Hygiène'], ['divers', 'Divers']] as const;

export default function Accueil() {
  const insets = useSafeAreaInsets();
  const { user, avatar } = useSession();
  const cart = useCart();
  const produits = useData<Produit[]>('/produits', FALLBACK_PRODUITS);
  const prisons = useData<Prison[]>('/prisons', FALLBACK_PRISONS);
  const cagnotte = useData<CagnotteSolde>('/cagnotte/solde', { solde: 148200, total_contributions: 0, total_depenses: 0, repas_disponibles: 59 });
  const [filtre, setFiltre] = useState<string>('tous');
  const [aCommander, setACommander] = useState<Produit | null>(null);
  const [choixCagnotte, setChoixCagnotte] = useState(false);

  const repasDispo = Math.floor(Math.max(cagnotte.data.solde, 0) / PRIX_REPAS_SOLIDAIRE);
  const liste = produits.data.filter((p) => filtre === 'tous' || p.type === filtre || (filtre === 'divers' && !['repas', 'boisson', 'hygiene'].includes(p.type)));

  const commanderDans = (p: Prison) => {
    cart.setPrison(p);
    if (aCommander) cart.add(aCommander, 1);
    setACommander(null);
    router.push({ pathname: '/commander/[prison_id]/detenu', params: { prison_id: String(p.id) } });
  };

  const refresh = async () => { await Promise.all([produits.reload(), prisons.reload(), cagnotte.reload()]); };

  return (
    <View style={s.screen}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: TAB_BAR_SPACE }} refreshControl={<RefreshControl refreshing={false} onRefresh={refresh} tintColor={C.mint} />}>
        <View style={st.header}>
          <Logo size={44} />
          <View style={{ flex: 1 }}>
            <Text style={st.brand}>{BRAND.nom}</Text>
            <Text style={st.slogan}>{BRAND.slogan}</Text>
          </View>
          <Pressable onPress={() => router.push('/profil')} accessibilityLabel="Profil">
            {avatar && avatar !== 'default_logo' ? <Image source={{ uri: avatar }} style={st.avatar} /> : <View style={[st.avatar, { alignItems: 'center', justifyContent: 'center', backgroundColor: C.card }]}><Ionicons name="person" size={20} color={C.white} /></View>}
          </Pressable>
        </View>

        {produits.offline && <View style={{ marginBottom: 12 }}><Notice tone="warn" icon="cloud-offline-outline">Mode hors-ligne : catalogue de secours affiché.</Notice></View>}

        <View style={st.banner}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={st.welcome}>Bienvenue {user?.nom?.split(' ')[0]} 👋</Text>
            <Text style={s.body}>Faites parvenir un repas chaud ou un kit d'hygiène à un proche détenu, ou offrez un repas à un détenu isolé.</Text>
          </View>
          <Plat3D size={112} style={{ marginRight: -8, marginVertical: -10 }} />
        </View>

        <View style={st.grid}>
          <ActionCard color={C.orange} icon="restaurant" title="Acheter un repas" text="Pour un proche détenu" onPress={() => router.push('/prisons')} />
          <ActionCard color={C.card} icon="hand-left" title="Demander un repas" text="Repas solidaire gratuit" onPress={() => router.push('/demander-solidaire')} />
          <ActionCard color={C.deep} border={C.mint} icon="heart" title="Cagnotte solidaire" text={formatFCFA(cagnotte.data.solde)} badge={`${repasDispo} repas dispo`} onPress={() => setChoixCagnotte(true)} />
          <ActionCard color={C.orange} icon="calendar" title="Abonnement repas" text="Un repas chaque jour" badge="1 Mois / 15j / 7j" onPress={() => router.push('/abonnement')} />
        </View>

        <Notice icon="shield-checkmark-outline">Paiement conservé en séquestre jusqu'à la remise confirmée par l'établissement. Les bénéficiaires solidaires restent anonymes.</Notice>

        <Text style={[s.h2, { marginTop: 22, marginBottom: 10 }]}>Produits & Menus</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 12 }}>
          {FILTRES.map(([id, label]) => (
            <Pressable key={id} onPress={() => setFiltre(id)} style={[st.filtre, filtre === id && { backgroundColor: C.orange, borderColor: C.orange }]}>
              <Text style={[st.filtreText, filtre === id && { color: C.white }]}>{label}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <View style={st.produits}>
          {liste.map((p) => (
            <View key={p.id} style={st.produit}>
              <Image source={{ uri: p.image_url ?? undefined }} style={st.img} />
              {p.regime_compatible.includes('diabetique') && <View style={st.diab}><Text style={st.diabText}>🩺 Diab.</Text></View>}
              <View style={{ padding: 8, flex: 1 }}>
                <Text style={st.nom} numberOfLines={2}>{p.nom}</Text>
                <Text style={st.prix}>{p.prix.toLocaleString('fr-FR')} <Text style={{ fontSize: 9 }}>FCFA</Text></Text>
              </View>
              <Pressable onPress={() => setACommander(p)} style={st.commander}><Text style={st.commanderText}>Commander</Text></Pressable>
            </View>
          ))}
        </View>
      </ScrollView>

      <Modal visible={!!aCommander} transparent animationType="slide" onRequestClose={() => setACommander(null)}>
        <Pressable style={st.overlay} onPress={() => setACommander(null)}>
          <Pressable style={st.sheet}>
            <Text style={s.h2}>Pour quel établissement ?</Text>
            <Text style={[s.body, { marginBottom: 12 }]}>{aCommander?.nom}</Text>
            <ScrollView style={{ maxHeight: 380 }}>
              {prisons.data.map((p) => {
                const ouvert = commandeOuverte(p.heure_limite_commande);
                return (
                  <Pressable key={p.id} disabled={!ouvert} onPress={() => commanderDans(p)} style={[st.prisonRow, !ouvert && { opacity: 0.45 }]}>
                    <Ionicons name="business" size={20} color={ouvert ? C.mint : C.inactive} />
                    <View style={{ flex: 1 }}>
                      <Text style={st.prisonNom}>{p.nom}</Text>
                      <Text style={st.prisonMeta}>{p.ville} · {ouvert ? `jusqu'à ${p.heure_limite_commande}` : 'fermé aujourd\'hui'}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={C.soft} />
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal visible={choixCagnotte} transparent animationType="fade" onRequestClose={() => setChoixCagnotte(false)}>
        <Pressable style={[st.overlay, { justifyContent: 'center', padding: 24 }]} onPress={() => setChoixCagnotte(false)}>
          <Pressable style={[st.sheet, { borderRadius: 22, gap: 12 }]}>
            <Text style={s.h2}>Cagnotte solidaire</Text>
            <Text style={s.body}>{repasDispo} repas peuvent être offerts aujourd'hui grâce aux dons.</Text>
            <Btn label="Consulter la cagnotte" icon="stats-chart" color={C.card} onPress={() => { setChoixCagnotte(false); router.push('/cagnotte'); }} />
            <Btn label="Soutenir un détenu" icon="heart" color={C.orange} onPress={() => { setChoixCagnotte(false); router.push({ pathname: '/cagnotte', params: { onglet: 'donner' } }); }} />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

function ActionCard({ color, border, icon, title, text, badge, onPress }: { color: string; border?: string; icon: keyof typeof Ionicons.glyphMap; title: string; text: string; badge?: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [st.action, { backgroundColor: color, borderColor: border ?? 'transparent' }, color === C.orange && st.actionShadow, pressed && { transform: [{ scale: 0.97 }] }]}>
      <View style={st.actionIcon}><Ionicons name={icon} size={22} color={icon === 'heart' ? C.gold : C.white} /></View>
      <Text style={st.actionTitle}>{title}</Text>
      <Text style={st.actionText} numberOfLines={1}>{text}</Text>
      {badge && <View style={st.badge}><Text style={st.badgeText}>{badge}</Text></View>}
    </Pressable>
  );
}

const st = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  brand: { color: C.white, fontFamily: F.bold, fontSize: 22, lineHeight: 26 },
  slogan: { color: C.soft, fontFamily: F.regular, fontSize: 12 },
  avatar: { width: 42, height: 42, borderRadius: 14, borderWidth: 2, borderColor: C.mint },
  banner: { backgroundColor: C.deep, borderRadius: 18, padding: 16, marginBottom: 14, flexDirection: 'row', alignItems: 'center', gap: 6, overflow: 'hidden' },
  welcome: { color: C.white, fontFamily: F.bold, fontSize: 18 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginBottom: 14 },
  action: { width: '47.5%', borderRadius: 18, padding: 14, minHeight: 130, borderWidth: 1.5 },
  actionShadow: { shadowColor: C.orange, shadowOpacity: 0.25, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
  actionIcon: { width: 40, height: 40, borderRadius: 14, backgroundColor: '#FFFFFF26', alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  actionTitle: { color: C.white, fontFamily: F.bold, fontSize: 15, lineHeight: 20 },
  actionText: { color: '#FFFFFFCC', fontFamily: F.regular, fontSize: 11.5 },
  badge: { alignSelf: 'flex-start', marginTop: 6, backgroundColor: '#00000033', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  badgeText: { color: C.white, fontFamily: F.bold, fontSize: 9.5 },
  filtre: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: C.card, backgroundColor: C.deep },
  filtreText: { color: C.soft, fontFamily: F.semi, fontSize: 12 },
  produits: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  produit: { width: '31%', backgroundColor: C.deep, borderRadius: 14, overflow: 'hidden' },
  img: { width: '100%', aspectRatio: 1.3, backgroundColor: C.card },
  diab: { position: 'absolute', top: 6, left: 6, backgroundColor: '#FFFFFFE6', borderRadius: 6, paddingHorizontal: 5, paddingVertical: 1 },
  diabText: { fontFamily: F.bold, fontSize: 9, color: '#1F3A93' },
  nom: { color: C.white, fontFamily: F.semi, fontSize: 11.5, lineHeight: 15 },
  prix: { color: C.mint, fontFamily: F.bold, fontSize: 12, marginTop: 4 },
  commander: { backgroundColor: C.orange, paddingVertical: 7, alignItems: 'center' },
  commanderText: { color: C.white, fontFamily: F.semi, fontSize: 11 },
  overlay: { flex: 1, backgroundColor: '#000000AA', justifyContent: 'flex-end' },
  sheet: { backgroundColor: C.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 34 },
  prisonRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.card },
  prisonNom: { color: C.white, fontFamily: F.semi, fontSize: 13 },
  prisonMeta: { color: C.soft, fontFamily: F.regular, fontSize: 11 },
});
