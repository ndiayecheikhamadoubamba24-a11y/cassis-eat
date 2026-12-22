import NetInfo from '@react-native-community/netinfo';
import * as SQLite from 'expo-sqlite';
import { Platform } from 'react-native';
import { api, ApiError } from '../api/client';

export interface PendingValidation {
  id: number; livraison_id: number; photo_base64: string; signature_base64: string;
  geo_latitude: number | null; geo_longitude: number | null; created_at: string;
}

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;
function db() {
  dbPromise ??= (async () => {
    const d = await SQLite.openDatabaseAsync('delice_carceral.db');
    await d.execAsync(`PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS pending_validations (
        id INTEGER PRIMARY KEY AUTOINCREMENT, livraison_id INTEGER NOT NULL UNIQUE,
        photo_base64 TEXT NOT NULL, signature_base64 TEXT NOT NULL,
        geo_latitude REAL, geo_longitude REAL, created_at TEXT NOT NULL);`);
    return d;
  })();
  return dbPromise;
}

/** Enregistre immédiatement la preuve en local, puis tente l'envoi. */
export async function enregistrerPreuve(p: Omit<PendingValidation, 'id' | 'created_at'>): Promise<'envoyee' | 'en_attente'> {
  if (Platform.OS === 'web') {
    await envoyer(p);
    return 'envoyee';
  }
  const d = await db();
  await d.runAsync(
    'INSERT OR REPLACE INTO pending_validations (livraison_id, photo_base64, signature_base64, geo_latitude, geo_longitude, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    p.livraison_id, p.photo_base64, p.signature_base64, p.geo_latitude, p.geo_longitude, new Date().toISOString(),
  );
  const { envoyees } = await synchroniser();
  return envoyees.includes(p.livraison_id) ? 'envoyee' : 'en_attente';
}

async function envoyer(p: Omit<PendingValidation, 'id' | 'created_at'>) {
  await api(`/livraisons/${p.livraison_id}/complete`, {
    body: { photo_base64: p.photo_base64, signature_base64: p.signature_base64, geo_latitude: p.geo_latitude, geo_longitude: p.geo_longitude },
    timeoutMs: 60000,
  });
}

let enCours = false;
export async function synchroniser(): Promise<{ envoyees: number[]; restantes: number }> {
  if (Platform.OS === 'web' || enCours) return { envoyees: [], restantes: 0 };
  enCours = true;
  const envoyees: number[] = [];
  try {
    const d = await db();
    const rows = await d.getAllAsync<PendingValidation>('SELECT * FROM pending_validations ORDER BY id');
    for (const row of rows) {
      try {
        await envoyer(row);
        envoyees.push(row.livraison_id);
        await d.runAsync('DELETE FROM pending_validations WHERE id = ?', row.id);
      } catch (e) {
        // Erreur métier (4xx) : la preuve ne sera jamais acceptée, on la retire de la file
        if (e instanceof ApiError && e.status >= 400 && e.status < 500 && e.status !== 401 && e.status !== 429) {
          await d.runAsync('DELETE FROM pending_validations WHERE id = ?', row.id);
        } else break; // réseau : on réessaiera plus tard
      }
    }
    const reste = await d.getFirstAsync<{ n: number }>('SELECT COUNT(*) as n FROM pending_validations');
    return { envoyees, restantes: reste?.n ?? 0 };
  } finally {
    enCours = false;
  }
}

export async function nombreEnAttente(): Promise<number> {
  if (Platform.OS === 'web') return 0;
  const r = await (await db()).getFirstAsync<{ n: number }>('SELECT COUNT(*) as n FROM pending_validations');
  return r?.n ?? 0;
}

/** Relance la synchronisation à chaque retour du réseau. */
export function demarrerSynchroAuto(onChange?: () => void) {
  return NetInfo.addEventListener((state) => {
    if (state.isConnected) void synchroniser().then(() => onChange?.());
  });
}
