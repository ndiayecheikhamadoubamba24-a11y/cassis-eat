import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/** SecureStore sur mobile, localStorage en développement web. */
export const storage = {
  get: (k: string) => (Platform.OS === 'web' ? Promise.resolve(globalThis.localStorage?.getItem(k) ?? null) : SecureStore.getItemAsync(k)),
  set: (k: string, v: string) => (Platform.OS === 'web' ? Promise.resolve(globalThis.localStorage?.setItem(k, v)) : SecureStore.setItemAsync(k, v)),
  del: (k: string) => (Platform.OS === 'web' ? Promise.resolve(globalThis.localStorage?.removeItem(k)) : SecureStore.deleteItemAsync(k)),
};

export const KEYS = {
  token: 'cassis_mobile_auth_token',
  clientName: 'cassis_client_name',
  avatar: 'cassis_client_avatar',
  favoris: 'cassis_favoris',
} as const;
