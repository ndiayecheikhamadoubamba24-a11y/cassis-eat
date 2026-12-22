import { Redirect } from 'expo-router';
import { useSession } from '../lib/session';

export default function Index() {
  const { user } = useSession();
  if (!user) return <Redirect href="/login" />;
  if (user.role === 'livreur') return <Redirect href="/tournees" />;
  return <Redirect href="/accueil" />;
}
