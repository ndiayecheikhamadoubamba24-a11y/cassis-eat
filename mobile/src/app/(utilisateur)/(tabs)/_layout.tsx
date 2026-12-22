import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F } from '../../../constants/theme';

type IconName = keyof typeof Ionicons.glyphMap;
const ICONS: Record<string, [IconName, IconName, string]> = {
  commandes: ['cart', 'cart-outline', 'Panier'],
  cagnotte: ['heart', 'heart-outline', 'Cagnotte'],
  accueil: ['home', 'home-outline', 'Accueil'],
  informations: ['information-circle', 'information-circle-outline', 'Infos'],
  profil: ['person', 'person-outline', 'Profil'],
};

function TabIcon({ focused, name }: { focused: boolean; name: string }) {
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.spring(scale, { toValue: focused ? 1.22 : 1, friction: 4, tension: 50, useNativeDriver: true }).start();
  }, [focused, scale]);
  const [on, off, label] = ICONS[name];
  return (
    <Animated.View style={{ alignItems: 'center', transform: [{ scale }] }}>
      <Ionicons name={focused ? on : off} size={22} color={focused ? C.orange : C.inactive} />
      <Text style={[st.label, { color: focused ? C.orange : C.inactive }]}>{label}</Text>
    </Animated.View>
  );
}

function HomeButton({ onPress, focused }: { onPress?: (...a: never[]) => void; focused: boolean }) {
  const scale = useRef(new Animated.Value(1)).current;
  return (
    <Pressable
      onPress={onPress as () => void}
      onPressIn={() => Animated.spring(scale, { toValue: 0.85, useNativeDriver: true }).start()}
      onPressOut={() => Animated.spring(scale, { toValue: 1, friction: 4, useNativeDriver: true }).start()}
      style={st.homeWrap}
      accessibilityLabel="Accueil"
    >
      <Animated.View style={[st.home, { backgroundColor: focused ? C.orangeActive : C.orange, transform: [{ scale }] }]}>
        <Ionicons name="home" size={26} color={C.white} />
      </Animated.View>
    </Pressable>
  );
}

export const unstable_settings = { anchor: 'accueil' };

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      backBehavior="initialRoute"
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarShowLabel: false,
        sceneStyle: { backgroundColor: C.bg },
        tabBarStyle: [st.bar, { bottom: Math.max(insets.bottom, 12) }],
        tabBarItemStyle: { paddingTop: 10 },
        tabBarIcon: ({ focused }) => (route.name === 'accueil' ? null : <TabIcon focused={focused} name={route.name} />),
      })}
    >
      <Tabs.Screen name="commandes" />
      <Tabs.Screen name="cagnotte" />
      <Tabs.Screen name="accueil" options={{ tabBarButton: (props) => <HomeButton onPress={props.onPress as never} focused={!!props['aria-selected']} /> }} />
      <Tabs.Screen name="informations" />
      <Tabs.Screen name="profil" />
    </Tabs>
  );
}

export const TAB_BAR_SPACE = 110;

const st = StyleSheet.create({
  bar: { position: 'absolute', left: 16, right: 16, height: 66, borderRadius: 30, backgroundColor: C.white, borderTopWidth: 0, elevation: 10, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  label: { fontFamily: F.semi, fontSize: 11, marginTop: 2 },
  homeWrap: { flex: 1, alignItems: 'center' },
  home: { width: 60, height: 60, borderRadius: 30, marginTop: -22, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: C.white, elevation: 8, shadowColor: C.orange, shadowOpacity: 0.35, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
});
