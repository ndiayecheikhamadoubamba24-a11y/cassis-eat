import { Poppins_400Regular, Poppins_600SemiBold, Poppins_700Bold, useFonts } from '@expo-google-fonts/poppins';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { C } from '../constants/theme';
import { CartProvider } from '../lib/cart';
import { SessionProvider, useSession } from '../lib/session';

SplashScreen.preventAutoHideAsync().catch(() => {});

function Root() {
  const { ready } = useSession();
  const [fonts] = useFonts({ Poppins_400Regular, Poppins_600SemiBold, Poppins_700Bold });
  useEffect(() => {
    if (ready && fonts) SplashScreen.hideAsync().catch(() => {});
  }, [ready, fonts]);
  if (!ready || !fonts) return null;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }} />;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <SessionProvider>
        <CartProvider>
          <StatusBar style="light" />
          <Root />
        </CartProvider>
      </SessionProvider>
    </SafeAreaProvider>
  );
}
