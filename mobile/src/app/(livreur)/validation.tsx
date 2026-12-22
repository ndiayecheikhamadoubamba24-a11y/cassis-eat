import NetInfo from '@react-native-community/netinfo';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Image, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import SignatureScreen, { type SignatureViewRef } from 'react-native-signature-canvas';
import { Btn, Header, Notice, s } from '../../components/ui';
import { C, F } from '../../constants/theme';
import { enregistrerPreuve } from '../../lib/offlineSync';

export default function ValidationLivraison() {
  const { id, reference, detenu } = useLocalSearchParams<{ id: string; reference: string; detenu: string }>();
  const [photo, setPhoto] = useState<string | null>(null);
  const [signature, setSignature] = useState<string | null>(null);
  const [online, setOnline] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'mint' | 'warn' | 'error'; text: string } | null>(null);
  const sigRef = useRef<SignatureViewRef>(null);

  useEffect(() => NetInfo.addEventListener((st) => setOnline(!!st.isConnected)), []);

  const prendrePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return;
    const r = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.5, base64: true });
    if (!r.canceled && r.assets[0].base64) setPhoto(`data:image/jpeg;base64,${r.assets[0].base64}`);
  };

  const valider = async () => {
    if (!photo || !signature) return;
    setBusy(true);
    setMsg(null);
    try {
      let geo: Location.LocationObject | null = null;
      if ((await Location.requestForegroundPermissionsAsync()).granted) {
        geo = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }).catch(() => null);
      }
      const r = await enregistrerPreuve({
        livraison_id: Number(id), photo_base64: photo, signature_base64: signature,
        geo_latitude: geo?.coords.latitude ?? null, geo_longitude: geo?.coords.longitude ?? null,
      });
      setMsg(r === 'envoyee'
        ? { tone: 'mint', text: 'Preuves envoyées. L\'établissement va confirmer la remise.' }
        : { tone: 'warn', text: 'Pas de réseau : preuves enregistrées sur le téléphone. Elles partiront automatiquement dès le retour de la connexion.' });
      setTimeout(() => router.back(), 1800);
    } catch (e) {
      setMsg({ tone: 'error', text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={s.screen}>
      <Header title="Preuve de livraison" subtitle={`${reference} · ${detenu}`} right={
        <View style={[st.net, { backgroundColor: online ? C.success : C.gold }]}><Text style={st.netText}>{online ? 'En ligne' : 'Hors-ligne'}</Text></View>} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} scrollEnabled={Platform.OS === 'web'}>
        <Text style={s.h2}>1. Photo du colis déposé</Text>
        {photo ? <Image source={{ uri: photo }} style={st.photo} /> : null}
        <Btn label={photo ? 'Reprendre la photo' : 'Prendre la photo'} icon="camera" color={photo ? C.card : C.orange} onPress={prendrePhoto} />

        <Text style={s.h2}>2. Signature de l'agent réceptionnaire</Text>
        <View style={st.sig}>
          <SignatureScreen
            ref={sigRef}
            onOK={(sig) => setSignature(sig)}
            onEmpty={() => setSignature(null)}
            onEnd={() => sigRef.current?.readSignature()}
            descriptionText=""
            webStyle={`.m-signature-pad{box-shadow:none;border:none;margin:0}.m-signature-pad--footer{display:none}body,html{height:100%}`}
            autoClear={false}
            imageType="image/png"
          />
        </View>
        <Btn label="Effacer la signature" outline color={C.soft} onPress={() => { sigRef.current?.clearSignature(); setSignature(null); }} />

        {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
        <Btn label="Valider le dépôt" icon="checkmark-circle" onPress={valider} loading={busy} disabled={!photo || !signature} />
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  net: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  netText: { color: C.white, fontFamily: F.bold, fontSize: 10.5 },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: 16 },
  sig: { height: 220, borderRadius: 16, overflow: 'hidden', backgroundColor: C.white },
});
