import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Btn, Card, Field, Header, Logo, Notice, s } from '../../../components/ui';
import { C, F } from '../../../constants/theme';
import { useSession } from '../../../lib/session';
import { TAB_BAR_SPACE } from './_layout';

const ROLES: Record<string, string> = { utilisateur: 'Client', admin: 'Administrateur', livreur: 'Livreur', representant_prison: 'Représentant prison', comptable: 'Comptable' };

export default function Profil() {
  const { user, avatar, updateProfil, logout } = useSession();
  const [nom, setNom] = useState(user?.nom ?? '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'mint' | 'error'; text: string } | null>(null);

  const photo = async (camera: boolean) => {
    const perm = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.6 };
    const r = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (!r.canceled) await updateProfil({ avatar: r.assets[0].uri });
  };

  const save = async () => {
    setBusy(true);
    try {
      await updateProfil({ nom: nom.trim() });
      setMsg({ tone: 'mint', text: 'Profil mis à jour.' });
    } catch (e) {
      setMsg({ tone: 'error', text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const deconnexion = () => {
    const go = async () => { await logout(); router.replace('/login'); };
    if (Platform.OS === 'web') void go();
    else Alert.alert('Déconnexion', 'Votre profil local sera effacé de cet appareil.', [{ text: 'Annuler', style: 'cancel' }, { text: 'Se déconnecter', style: 'destructive', onPress: go }]);
  };

  return (
    <View style={s.screen}>
      <Header title="Mon profil" back={false} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: TAB_BAR_SPACE, gap: 14 }}>
        <View style={{ alignItems: 'center', gap: 10 }}>
          {avatar && avatar !== 'default_logo' ? <Image source={{ uri: avatar }} style={st.avatar} /> : <Logo size={96} />}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {([['camera-outline', 'Caméra', () => photo(true)], ['images-outline', 'Galerie', () => photo(false)], ['refresh', 'Logo', () => updateProfil({ avatar: null })]] as const).map(([icon, label, fn]) => (
              <Pressable key={label} onPress={fn} style={st.chip}><Ionicons name={icon} size={15} color={C.mint} /><Text style={st.chipText}>{label}</Text></Pressable>
            ))}
          </View>
          <Text style={st.role}>{ROLES[user?.role ?? 'utilisateur']}</Text>
        </View>
        <Card>
          <Field label="Nom d'usage" value={nom} onChangeText={setNom} />
          {msg && <View style={{ marginBottom: 10 }}><Notice tone={msg.tone}>{msg.text}</Notice></View>}
          <Btn label="Enregistrer" onPress={save} loading={busy} disabled={nom.trim().length < 2 || nom === user?.nom} />
        </Card>
        <Notice icon="lock-closed-outline">Vos données sont conservées conformément à la loi sénégalaise sur les données personnelles (CDP). Vous pouvez demander leur suppression à contact@delicecarceral.org.</Notice>
        <Btn label="Se déconnecter" icon="log-out-outline" outline color={C.error} onPress={deconnexion} />
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  avatar: { width: 96, height: 96, borderRadius: 30, borderWidth: 2, borderColor: C.mint },
  chip: { flexDirection: 'row', gap: 5, alignItems: 'center', paddingHorizontal: 11, paddingVertical: 6, borderRadius: 18, backgroundColor: C.deep },
  chipText: { color: C.mint, fontFamily: F.semi, fontSize: 12 },
  role: { color: C.soft, fontFamily: F.semi, fontSize: 12 },
});
