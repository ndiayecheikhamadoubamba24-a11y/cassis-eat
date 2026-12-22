import { BRAND } from '@cassis/shared';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn, Field, Logo, Notice, s } from '../../components/ui';
import { C, F } from '../../constants/theme';
import { useSession } from '../../lib/session';

export default function Login() {
  const insets = useSafeAreaInsets();
  const { loginClient, loginCollaborateur } = useSession();
  const [onglet, setOnglet] = useState<'client' | 'collab'>('client');
  const [nom, setNom] = useState('');
  const [avatar, setAvatar] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const choisirPhoto = async (camera: boolean) => {
    const perm = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.6 };
    const r = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (!r.canceled) setAvatar(r.assets[0].uri);
  };

  const go = async () => {
    setBusy(true);
    setError(null);
    try {
      if (onglet === 'client') {
        await loginClient(nom.trim(), avatar);
        router.replace('/accueil');
      } else {
        const u = await loginCollaborateur(email.trim(), password);
        router.replace(u.role === 'livreur' ? '/tournees' : '/accueil');
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 24, paddingTop: insets.top + 40, gap: 18 }} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: 'center', gap: 10 }}>
          <Logo size={84} />
          <Text style={st.brand}>{BRAND.nom}</Text>
          <Text style={st.slogan}>« {BRAND.slogan} »</Text>
        </View>

        <View style={st.tabs}>
          {(['client', 'collab'] as const).map((t) => (
            <Pressable key={t} onPress={() => { setOnglet(t); setError(null); }} style={[st.tab, onglet === t && st.tabActive]}>
              <Text style={[st.tabText, onglet === t && { color: C.white }]}>{t === 'client' ? 'Profil client' : 'Collaborateur'}</Text>
            </Pressable>
          ))}
        </View>

        {onglet === 'client' ? (
          <View>
            <View style={{ alignItems: 'center', marginBottom: 16 }}>
              {avatar ? <Image source={{ uri: avatar }} style={st.avatar} /> : <Logo size={88} />}
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                <Pressable onPress={() => choisirPhoto(true)} style={st.chip}><Ionicons name="camera-outline" size={16} color={C.mint} /><Text style={st.chipText}>Caméra</Text></Pressable>
                <Pressable onPress={() => choisirPhoto(false)} style={st.chip}><Ionicons name="images-outline" size={16} color={C.mint} /><Text style={st.chipText}>Galerie</Text></Pressable>
                {avatar && <Pressable onPress={() => setAvatar(null)} style={st.chip}><Ionicons name="refresh" size={16} color={C.mint} /><Text style={st.chipText}>Logo</Text></Pressable>}
              </View>
            </View>
            <Field label="Votre nom ou prénom" placeholder="Ex. Aminata" value={nom} onChangeText={setNom} autoCapitalize="words" />
            <Notice icon="shield-checkmark-outline">Aucun mot de passe : votre profil est protégé sur cet appareil. Vos paiements restent sécurisés jusqu'à la remise du repas.</Notice>
          </View>
        ) : (
          <View>
            <Field label="E-mail" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
            <Field label="Mot de passe" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" />
          </View>
        )}

        {error && <Notice tone="error" icon="alert-circle-outline">{error}</Notice>}
        <Btn label={onglet === 'client' ? 'Commencer' : 'Se connecter'} onPress={go} loading={busy} disabled={onglet === 'client' ? nom.trim().length < 2 : !email || !password} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  brand: { color: C.white, fontFamily: F.bold, fontSize: 28 },
  slogan: { color: C.soft, fontFamily: F.regular, fontSize: 14 },
  tabs: { flexDirection: 'row', backgroundColor: C.deep, borderRadius: 14, padding: 4 },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 11, alignItems: 'center' },
  tabActive: { backgroundColor: C.orange },
  tabText: { color: C.soft, fontFamily: F.semi, fontSize: 13 },
  avatar: { width: 88, height: 88, borderRadius: 28, borderWidth: 2, borderColor: C.mint },
  chip: { flexDirection: 'row', gap: 6, alignItems: 'center', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, backgroundColor: C.deep },
  chipText: { color: C.mint, fontFamily: F.semi, fontSize: 12 },
});
