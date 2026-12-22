import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F } from '../constants/theme';

const LOGO_MARK = require('../../assets/logo-mark.png');
const LOGO_FULL = require('../../assets/logo-full.png');

/** Emblème Cassis Eats sur fond blanc arrondi (lisible sur le fond vert). */
export function Logo({ size = 44 }: { size?: number }) {
  return (
    <View style={[s.logo, { width: size, height: size, borderRadius: size * 0.28, padding: size * 0.1 }]}>
      <Image source={LOGO_MARK} style={{ width: '100%', height: '100%' }} resizeMode="contain" accessibilityLabel="Cassis Eats" />
    </View>
  );
}

/** Logo complet (emblème + nom + slogan) dans une carte blanche. */
export function LogoComplet({ width = 260 }: { width?: number }) {
  return (
    <View style={[s.logoFull, { width }]}>
      <Image source={LOGO_FULL} style={{ width: width - 36, height: (width - 36) / 1.16 }} resizeMode="contain" accessibilityLabel="Cassis Eats — Nourrir avec dignité" />
    </View>
  );
}

export function Header({ title, subtitle, back = true, right }: { title: string; subtitle?: string; back?: boolean; right?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.header, { paddingTop: insets.top + 8 }]}>
      {back && (
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} hitSlop={12} style={s.back} accessibilityLabel="Retour">
          <Ionicons name="chevron-back" size={22} color={C.white} />
        </Pressable>
      )}
      <View style={{ flex: 1 }}>
        <Text style={s.title} numberOfLines={1}>{title}</Text>
        {subtitle ? <Text style={s.subtitle} numberOfLines={1}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

export function Btn({ label, onPress, color = C.orange, icon, disabled, loading, style, outline }: {
  label: string; onPress: () => void; color?: string; icon?: keyof typeof Ionicons.glyphMap; disabled?: boolean; loading?: boolean; style?: ViewStyle; outline?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [s.btn, outline ? { borderWidth: 1.5, borderColor: color } : { backgroundColor: color }, (disabled || loading) && { opacity: 0.5 }, pressed && { transform: [{ scale: 0.97 }] }, style]}
    >
      {loading ? <ActivityIndicator color={outline ? color : C.white} /> : (
        <>
          {icon && <Ionicons name={icon} size={18} color={outline ? color : C.white} />}
          <Text style={[s.btnText, outline && { color }]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

export function Field({ label, ...props }: TextInputProps & { label?: string }) {
  return (
    <View style={{ marginBottom: 12 }}>
      {label && <Text style={s.label}>{label}</Text>}
      <TextInput placeholderTextColor="#9DAA82" {...props} style={[s.input, props.multiline && { minHeight: 90, textAlignVertical: 'top' }, props.style]} />
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Notice({ icon = 'information-circle-outline', children, tone = 'mint' }: { icon?: keyof typeof Ionicons.glyphMap; children: ReactNode; tone?: 'mint' | 'warn' | 'error' }) {
  const color = tone === 'warn' ? C.gold : tone === 'error' ? C.error : C.mint;
  return (
    <View style={[s.notice, { borderColor: color + '55' }]}>
      <Ionicons name={icon} size={18} color={color} />
      <Text style={[s.noticeText]}>{children}</Text>
    </View>
  );
}

export function Empty({ text, icon = 'file-tray-outline' }: { text: string; icon?: keyof typeof Ionicons.glyphMap }) {
  return (
    <View style={{ alignItems: 'center', padding: 40, gap: 10 }}>
      <Ionicons name={icon} size={40} color={C.soft} />
      <Text style={{ color: C.soft, fontFamily: F.regular, textAlign: 'center' }}>{text}</Text>
    </View>
  );
}

const STATUTS: Record<string, [string, string]> = {
  en_attente_paiement: ['Paiement en attente', '#8E8E93'], payee: ['Reçue', C.wave], en_preparation: ['Préparée', C.gold],
  en_livraison: ['En livraison', C.mint], livree: ['Livrée', C.success], annulee: ['Annulée', '#E74C3C'],
  en_attente: ['En attente', C.gold], financee: ['Financée', C.success], rejetee: ['Rejetée', '#E74C3C'],
  actif: ['Actif', C.success], termine: ['Terminé', '#8E8E93'], annule: ['Annulé', '#E74C3C'],
};
export function StatutPill({ statut }: { statut: string }) {
  const [label, color] = STATUTS[statut] ?? [statut, C.soft];
  return (
    <View style={[s.pill, { backgroundColor: color + '26', borderColor: color + '66' }]}>
      <Text style={[s.pillText, { color }]}>{label}</Text>
    </View>
  );
}

export const s = StyleSheet.create({
  logo: { backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' },
  logoFull: { alignSelf: 'center', backgroundColor: C.white, borderRadius: 24, paddingHorizontal: 18, paddingVertical: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingBottom: 12, backgroundColor: C.bg },
  back: { width: 36, height: 36, borderRadius: 12, backgroundColor: C.deep, alignItems: 'center', justifyContent: 'center' },
  title: { color: C.white, fontFamily: F.bold, fontSize: 20, lineHeight: 26 },
  subtitle: { color: C.soft, fontFamily: F.regular, fontSize: 12 },
  btn: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', paddingVertical: 14, paddingHorizontal: 18, borderRadius: 14 },
  btnText: { color: C.white, fontFamily: F.semi, fontSize: 14.5 },
  label: { color: C.soft, fontFamily: F.semi, fontSize: 12, marginBottom: 6 },
  input: { backgroundColor: C.deep, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, color: C.white, fontFamily: F.regular, fontSize: 14, borderWidth: 1, borderColor: C.card },
  card: { backgroundColor: C.deep, borderRadius: 18, padding: 16, borderWidth: 1, borderColor: C.card },
  notice: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', padding: 12, borderRadius: 14, borderWidth: 1, backgroundColor: C.deep },
  noticeText: { flex: 1, color: C.soft, fontFamily: F.regular, fontSize: 12, lineHeight: 18 },
  pill: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, borderWidth: 1 },
  pillText: { fontFamily: F.bold, fontSize: 10 },
  screen: { flex: 1, backgroundColor: C.bg },
  h2: { color: C.white, fontFamily: F.bold, fontSize: 17 },
  body: { color: C.soft, fontFamily: F.regular, fontSize: 13, lineHeight: 19 },
});
