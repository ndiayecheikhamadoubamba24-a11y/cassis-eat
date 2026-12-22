import { formatFCFA, type Produit } from '@cassis/shared';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, FlatList, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header, s } from '../../../../components/ui';
import { FALLBACK_PRODUITS } from '../../../../constants/fallbackData';
import { C, F } from '../../../../constants/theme';
import { RetourPrisons } from '../../../../components/RetourPrisons';
import { useCart } from '../../../../lib/cart';
import { KEYS, storage } from '../../../../lib/storage';
import { useData } from '../../../../lib/useData';

const CATS = [['tout', 'Tout'], ['favoris', '♥ Favoris'], ['repas', 'Repas'], ['boisson', 'Boissons'], ['hygiene', 'Hygiène'], ['vetement', 'Vêtements'], ['papeterie', 'Livres'], ['divers', 'Divers']] as const;

export default function Produits() {
  const insets = useSafeAreaInsets();
  const cart = useCart();
  const { data } = useData<Produit[]>('/produits', FALLBACK_PRODUITS);
  const [cat, setCat] = useState<string>('tout');
  const [q, setQ] = useState('');
  const [favoris, setFavoris] = useState<number[]>([]);
  const slide = useRef(new Animated.Value(120)).current;
  const regime = cart.detenu?.regime_alimentaire;

  useEffect(() => { storage.get(KEYS.favoris).then((v) => v && setFavoris(JSON.parse(v))); }, []);
  useEffect(() => {
    Animated.spring(slide, { toValue: cart.count > 0 ? 0 : 120, useNativeDriver: true, friction: 7 }).start();
  }, [cart.count, slide]);

  const toggleFav = (id: number) => {
    const next = favoris.includes(id) ? favoris.filter((x) => x !== id) : [...favoris, id];
    setFavoris(next);
    void storage.set(KEYS.favoris, JSON.stringify(next));
  };

  const liste = useMemo(() => data.filter((p) =>
    (cat === 'tout' || (cat === 'favoris' ? favoris.includes(p.id) : p.type === cat))
    && (!q || p.nom.toLowerCase().includes(q.toLowerCase()))
    && (!regime || regime === 'normal' || p.type !== 'repas' || p.regime_compatible.includes(regime)),
  ), [data, cat, q, favoris, regime]);

  if (!cart.prison) return <RetourPrisons />;

  return (
    <View style={s.screen}>
      <Header title="Repas & produits" subtitle={`Étape 3 sur 5 · pour ${cart.detenu?.nom ?? ''}`} />
      <View style={{ paddingHorizontal: 16, gap: 10 }}>
        <View style={st.search}>
          <Ionicons name="search" size={18} color={C.soft} />
          <TextInput value={q} onChangeText={setQ} placeholder="Rechercher un produit" placeholderTextColor="#9DAA82" style={st.searchInput} />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 8 }}>
          {CATS.map(([id, l]) => (
            <Pressable key={id} onPress={() => setCat(id)} style={[st.cat, cat === id && { backgroundColor: C.orange, borderColor: C.orange }]}>
              <Text style={[st.catText, cat === id && { color: C.white }]}>{l}</Text>
            </Pressable>
          ))}
        </ScrollView>
        {regime && regime !== 'normal' && <Text style={st.regime}>🩺 Seuls les repas compatibles avec le régime « {regime} » sont proposés.</Text>}
      </View>
      <FlatList
        data={liste}
        numColumns={2}
        keyExtractor={(p) => String(p.id)}
        columnWrapperStyle={{ gap: 12 }}
        contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 140 }}
        ListEmptyComponent={<Text style={[s.body, { textAlign: 'center', marginTop: 30 }]}>Aucun produit dans cette catégorie.</Text>}
        renderItem={({ item: p }) => {
          const qte = cart.items[p.id]?.quantite ?? 0;
          return (
            <View style={st.card}>
              <Image source={{ uri: p.image_url ?? undefined }} style={st.img} />
              <Pressable onPress={() => toggleFav(p.id)} style={st.fav} hitSlop={8}><Ionicons name={favoris.includes(p.id) ? 'heart' : 'heart-outline'} size={18} color={C.orange} /></Pressable>
              <View style={{ padding: 10, flex: 1 }}>
                <Text style={st.nom} numberOfLines={2}>{p.nom}</Text>
                <Text style={st.desc} numberOfLines={2}>{p.description}</Text>
                <Text style={st.prix}>{formatFCFA(p.prix)}</Text>
              </View>
              {qte === 0 ? (
                <Pressable onPress={() => cart.add(p)} style={st.add}><Ionicons name="add" size={18} color={C.white} /><Text style={st.addText}>Ajouter</Text></Pressable>
              ) : (
                <View style={st.qty}>
                  <Pressable onPress={() => cart.add(p, -1)} style={st.qtyBtn} accessibilityLabel="Retirer"><Ionicons name="remove" size={18} color={C.white} /></Pressable>
                  <Text style={st.qtyText}>{qte}</Text>
                  <Pressable onPress={() => cart.add(p, 1)} style={st.qtyBtn} accessibilityLabel="Ajouter"><Ionicons name="add" size={18} color={C.white} /></Pressable>
                </View>
              )}
            </View>
          );
        }}
      />
      <Animated.View style={[st.bar, { bottom: insets.bottom + 12, transform: [{ translateY: slide }] }]}>
        <Pressable onPress={() => router.push({ pathname: '/commander/[prison_id]/resume', params: { prison_id: String(cart.prison!.id) } })} style={st.barInner}>
          <View style={st.barCount}><Text style={st.barCountText}>{cart.count}</Text></View>
          <Text style={st.barText}>Voir le panier</Text>
          <Text style={st.barTotal}>{formatFCFA(cart.total)}</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const st = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.deep, borderRadius: 12, paddingHorizontal: 12 },
  searchInput: { flex: 1, paddingVertical: 11, color: C.white, fontFamily: F.regular, fontSize: 14 },
  cat: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 18, borderWidth: 1, borderColor: C.card, backgroundColor: C.deep },
  catText: { color: C.soft, fontFamily: F.semi, fontSize: 12 },
  regime: { color: C.gold, fontFamily: F.regular, fontSize: 11.5 },
  card: { flex: 1, backgroundColor: C.deep, borderRadius: 16, overflow: 'hidden' },
  img: { width: '100%', aspectRatio: 1.5, backgroundColor: C.card },
  fav: { position: 'absolute', top: 8, right: 8, backgroundColor: '#FFFFFFE6', borderRadius: 14, padding: 4 },
  nom: { color: C.white, fontFamily: F.semi, fontSize: 13 },
  desc: { color: C.soft, fontFamily: F.regular, fontSize: 10.5, marginTop: 2 },
  prix: { color: C.mint, fontFamily: F.bold, fontSize: 13, marginTop: 6 },
  add: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 4, backgroundColor: C.orange, paddingVertical: 9 },
  addText: { color: C.white, fontFamily: F.semi, fontSize: 12.5 },
  qty: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: C.card },
  qtyBtn: { padding: 9, backgroundColor: C.orange },
  qtyText: { color: C.white, fontFamily: F.bold, fontSize: 15 },
  bar: { position: 'absolute', left: 16, right: 16 },
  barInner: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.orange, borderRadius: 18, padding: 14, elevation: 8, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  barCount: { backgroundColor: C.white, borderRadius: 10, minWidth: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  barCountText: { color: C.orange, fontFamily: F.bold },
  barText: { flex: 1, color: C.white, fontFamily: F.semi, fontSize: 15 },
  barTotal: { color: C.white, fontFamily: F.bold, fontSize: 15 },
});
