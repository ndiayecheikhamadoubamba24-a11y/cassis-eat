import { storage, KEYS } from '../lib/storage';

export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://127.0.0.1:8000/api').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function api<T = unknown>(path: string, options: { method?: string; body?: unknown; timeoutMs?: number } = {}): Promise<T> {
  const token = await storage.get(KEYS.token);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 15000);
  try {
    const res = await fetch(`${API_URL}${path}`, {
      method: options.method ?? (options.body !== undefined ? 'POST' : 'GET'),
      headers: {
        Accept: 'application/json',
        ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
    if (res.status === 204) return undefined as T;
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const first = data.errors ? (Object.values(data.errors)[0] as string[])[0] : undefined;
      throw new ApiError(res.status, first ?? data.message ?? `Erreur ${res.status}`);
    }
    return data as T;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError(0, 'Connexion au serveur impossible. Vérifiez votre réseau.');
  } finally {
    clearTimeout(timer);
  }
}

/** Lecture avec repli sur des données locales si le serveur est injoignable. */
export async function apiOr<T>(path: string, fallback: T): Promise<{ data: T; offline: boolean }> {
  try {
    return { data: await api<T>(path), offline: false };
  } catch (e) {
    if (e instanceof ApiError && e.status !== 0) throw e;
    return { data: fallback, offline: true };
  }
}
