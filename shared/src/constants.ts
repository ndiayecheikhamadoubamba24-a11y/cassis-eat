import type { FormuleAbonnement } from './enums';

export const BRAND = { nom: 'Cassis Eats', sousTitre: 'un projet Délice Carcéral', slogan: 'Nourrir avec dignité' } as const;
export const PRIX_REPAS_SOLIDAIRE = 2500;
export const PRIX_REPAS_ABONNEMENT = 2250;
export const WAVE_MERCHANT_URL = 'https://pay.wave.com/m/M_sn_Lsyg0G4NLUje/c/sn/';

export const FORMULES: Record<Exclude<FormuleAbonnement, 'custom'>, { jours: number; label: string }> = {
  mensuel_30d: { jours: 30, label: '1 Mois' },
  quinzaine_15d: { jours: 15, label: '15 jours' },
  hebdo_7d: { jours: 7, label: '7 jours' },
};

/** Prix d'un abonnement : 2 250 FCFA/repas au-delà de 3 jours, 2 500 sinon. */
export function prixAbonnement(jours: number): number {
  if (jours <= 0) return 0;
  return jours * (jours > 3 ? PRIX_REPAS_ABONNEMENT : PRIX_REPAS_SOLIDAIRE);
}

export function waveUrl(montant: number): string {
  return `${WAVE_MERCHANT_URL}?amount=${Math.round(montant)}`;
}

/** Distance en km entre deux points GPS (formule de Haversine). */
export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371, rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1), dLon = rad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/** Vrai si l'heure actuelle (HH:MM) est avant l'heure limite de commande. */
export function commandeOuverte(heureLimite: string, now: Date = new Date()): boolean {
  const [h, m] = heureLimite.split(':').map(Number);
  return now.getHours() * 60 + now.getMinutes() < h * 60 + m;
}

export function formatFCFA(n: number): string {
  return `${Math.round(n).toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' ')} FCFA`;
}

/** Anonymise un nom : "Babacar Ndiaye" -> "B. N***". */
export function anonymiser(nom: string): string {
  const parts = nom.trim().split(/\s+/);
  if (parts.length === 1) return `${parts[0][0] ?? '?'}***`;
  return `${parts[0][0]}. ${parts[parts.length - 1][0]}***`;
}
