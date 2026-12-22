import { Redirect, Stack } from 'expo-router';
import { useEffect } from 'react';
import { C } from '../../constants/theme';
import { demarrerSynchroAuto } from '../../lib/offlineSync';
import { useSession } from '../../lib/session';

export default function LivreurLayout() {
  const { user } = useSession();
  useEffect(() => demarrerSynchroAuto(), []);
  if (!user) return <Redirect href="/login" />;
  if (user.role !== 'livreur') return <Redirect href="/accueil" />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }} />;
}
