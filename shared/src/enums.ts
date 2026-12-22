export const USER_ROLES = ['utilisateur', 'admin', 'livreur', 'representant_prison', 'comptable'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const REGIMES = ['normal', 'diabetique', 'autre'] as const;
export type RegimeType = (typeof REGIMES)[number];

export const VERIFICATION_STATUTS = ['a_verifier', 'verifie', 'introuvable'] as const;
export type VerificationStatut = (typeof VERIFICATION_STATUTS)[number];

export const PRODUIT_CATEGORIES = ['repas', 'boisson', 'hygiene', 'vetement', 'papeterie', 'divers'] as const;
export type ProduitCategorie = (typeof PRODUIT_CATEGORIES)[number];

export const COMMANDE_TYPES = ['standard', 'solidaire'] as const;
export type CommandeType = (typeof COMMANDE_TYPES)[number];

export const COMMANDE_STATUTS = ['en_attente_paiement', 'payee', 'en_preparation', 'en_livraison', 'livree', 'annulee'] as const;
export type CommandeStatut = (typeof COMMANDE_STATUTS)[number];

export const DEMANDE_STATUTS = ['en_attente', 'financee', 'rejetee'] as const;
export type DemandeSolidaireStatut = (typeof DEMANDE_STATUTS)[number];

/** Valeurs uniques pour la cagnotte (remplace l'ancien couple credit/debit). */
export const CAGNOTTE_TYPES = ['contribution', 'allocation', 'depense'] as const;
export type CagnotteMouvementType = (typeof CAGNOTTE_TYPES)[number];

export const LIVRAISON_STATUTS = ['en_attente', 'recuperee', 'a_valider', 'livree', 'echec'] as const;
export type LivraisonStatut = (typeof LIVRAISON_STATUTS)[number];

export const MODES_PAIEMENT = ['wave', 'orange_money', 'free_money', 'carte', 'cagnotte'] as const;
export type ModePaiement = (typeof MODES_PAIEMENT)[number];

export const FORMULES_ABONNEMENT = ['mensuel_30d', 'quinzaine_15d', 'hebdo_7d', 'custom'] as const;
export type FormuleAbonnement = (typeof FORMULES_ABONNEMENT)[number];

/** Transitions de statut autorisées pour une commande. */
export const COMMANDE_TRANSITIONS: Record<CommandeStatut, CommandeStatut[]> = {
  en_attente_paiement: ['payee', 'annulee'],
  payee: ['en_preparation', 'annulee'],
  en_preparation: ['en_livraison'],
  en_livraison: ['livree'],
  livree: [],
  annulee: [],
};
