import { api } from '../api/client';

/** Version web : pas de base SQLite, la preuve est envoyée directement. */
export interface PendingValidation {
  id: number; livraison_id: number; photo_base64: string; signature_base64: string;
  geo_latitude: number | null; geo_longitude: number | null; created_at: string;
}

export async function enregistrerPreuve(p: Omit<PendingValidation, 'id' | 'created_at'>): Promise<'envoyee' | 'en_attente'> {
  await api(`/livraisons/${p.livraison_id}/complete`, { body: p, timeoutMs: 60000 });
  return 'envoyee';
}
export const synchroniser = async () => ({ envoyees: [] as number[], restantes: 0 });
export const nombreEnAttente = async () => 0;
export const demarrerSynchroAuto = (_onChange?: () => void) => () => {};
