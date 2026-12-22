import type { ModePaiement } from '@cassis/shared';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { C, F } from '../constants/theme';

export const MOYENS: { id: Exclude<ModePaiement, 'cagnotte'>; label: string; color: string; sigle: string; tel: boolean }[] = [
  { id: 'wave', label: 'Wave', color: '#1DA1F2', sigle: 'W', tel: false },
  { id: 'orange_money', label: 'Orange Money', color: '#FF6B00', sigle: 'OM', tel: true },
  { id: 'free_money', label: 'Mixx / Free Money', color: '#CD1E25', sigle: 'FM', tel: true },
  { id: 'carte', label: 'Carte bancaire', color: '#2C3E50', sigle: 'CB', tel: false },
];

export function PaymentPicker({ value, onChange, only }: { value: string | null; onChange: (m: (typeof MOYENS)[number]['id']) => void; only?: string[] }) {
  return (
    <View style={{ gap: 10 }}>
      {MOYENS.filter((m) => !only || only.includes(m.id)).map((m) => {
        const active = value === m.id;
        return (
          <Pressable key={m.id} onPress={() => onChange(m.id)} style={[st.row, active && { borderColor: C.orange, backgroundColor: C.card }]} accessibilityRole="radio" accessibilityState={{ selected: active }}>
            <View style={[st.logo, { backgroundColor: m.color }]}><Text style={st.sigle}>{m.sigle}</Text></View>
            <Text style={st.label}>{m.label}</Text>
            <Ionicons name={active ? 'radio-button-on' : 'radio-button-off'} size={22} color={active ? C.orange : C.soft} />
          </Pressable>
        );
      })}
    </View>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14, borderWidth: 1.5, borderColor: C.card, backgroundColor: C.deep },
  logo: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  sigle: { color: '#fff', fontFamily: F.bold, fontSize: 13 },
  label: { flex: 1, color: C.white, fontFamily: F.semi, fontSize: 14 },
});
