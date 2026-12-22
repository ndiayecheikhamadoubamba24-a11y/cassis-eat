import type { User } from '@cassis/shared';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, ApiError } from '../api/client';
import { KEYS, storage } from './storage';

interface Session {
  ready: boolean;
  user: User | null;
  avatar: string | null;
  loginClient: (nom: string, avatar: string | null) => Promise<void>;
  loginCollaborateur: (email: string, password: string) => Promise<User>;
  updateProfil: (data: { nom?: string; avatar?: string | null }) => Promise<void>;
  logout: () => Promise<void>;
}

const Ctx = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [avatar, setAvatar] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setAvatar(await storage.get(KEYS.avatar));
      const token = await storage.get(KEYS.token);
      if (token) {
        try {
          setUser(await api<User>('/auth/me'));
        } catch (e) {
          // Hors-ligne : on garde la session locale (nom d'usage) pour ne pas bloquer l'utilisateur
          if (e instanceof ApiError && e.status === 401) await storage.del(KEYS.token);
          else {
            const nom = await storage.get(KEYS.clientName);
            if (nom) setUser({ id: 0, nom, role: 'utilisateur', actif: true, telephone_verifie: false });
          }
        }
      }
      setReady(true);
    })();
  }, []);

  const loginClient = useCallback(async (nom: string, av: string | null) => {
    const res = await api<{ user: User; token: string }>('/auth/client', { body: { nom } });
    await storage.set(KEYS.token, res.token);
    await storage.set(KEYS.clientName, nom);
    await storage.set(KEYS.avatar, av ?? 'default_logo');
    setAvatar(av ?? 'default_logo');
    setUser(res.user);
  }, []);

  const loginCollaborateur = useCallback(async (email: string, password: string) => {
    const res = await api<{ user: User; token: string }>('/auth/login', { body: { email, password } });
    await storage.set(KEYS.token, res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const updateProfil = useCallback(async (data: { nom?: string; avatar?: string | null }) => {
    if (data.nom) {
      const u = await api<User>('/auth/profile', { body: { nom: data.nom } });
      await storage.set(KEYS.clientName, data.nom);
      setUser(u);
    }
    if (data.avatar !== undefined) {
      await storage.set(KEYS.avatar, data.avatar ?? 'default_logo');
      setAvatar(data.avatar ?? 'default_logo');
    }
  }, []);

  const logout = useCallback(async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => {});
    await Promise.all([storage.del(KEYS.token), storage.del(KEYS.clientName), storage.del(KEYS.avatar)]);
    setUser(null);
    setAvatar(null);
  }, []);

  return <Ctx.Provider value={{ ready, user, avatar, loginClient, loginCollaborateur, updateProfil, logout }}>{children}</Ctx.Provider>;
}

export function useSession() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useSession hors SessionProvider');
  return s;
}
