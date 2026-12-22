import { Redirect, Stack } from 'expo-router';
import { C } from '../../constants/theme';
import { useSession } from '../../lib/session';

export default function UtilisateurLayout() {
  const { user } = useSession();
  if (!user) return <Redirect href="/login" />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }} />;
}
