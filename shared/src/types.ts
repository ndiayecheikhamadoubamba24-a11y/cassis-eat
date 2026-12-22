import type {
  CagnotteMouvementType, CommandeStatut, CommandeType, DemandeSolidaireStatut, FormuleAbonnement,
  LivraisonStatut, ModePaiement, ProduitCategorie, RegimeType, UserRole, VerificationStatut,
} from './enums';

export interface Prison {
  id: number; nom: string; ville: string; adresse?: string | null; telephone?: string | null;
  latitude: number; longitude: number; heure_limite_commande: string; heure_livraison: string; actif: boolean;
}
export interface User {
  id: number; nom: string; email?: string | null; telephone?: string | null; telephone_verifie: boolean;
  role: UserRole; prison_id?: number | null; avatar_url?: string | null; actif: boolean;
}
export interface Detenu {
  id: number; prison_id: number; nom: string; numero_cellule: string;
  regime_alimentaire: RegimeType | null; statut_verification: VerificationStatut;
  verifie_par?: number | null; verifie_le?: string | null;
}
export interface Produit {
  id: number; type: ProduitCategorie; nom: string; description?: string | null; prix: number;
  regime_compatible: RegimeType[]; image_url?: string | null; actif: boolean;
}
export interface LigneCommande { produit_id: number; quantite: number; prix_unitaire: number; produit?: Produit }
export interface Commande {
  id: number; reference: string; utilisateur_id?: number | null; prison_id: number; detenu_id: number;
  livreur_id?: number | null; montant_total: number; type: CommandeType; statut: CommandeStatut;
  mode_paiement: ModePaiement; escrow_libere: boolean; created_at: string;
  lignes?: LigneCommande[]; prison?: Prison; detenu?: Detenu;
}
export interface DemandeSolidaire {
  id: number; detenu_id: number; signale_par?: number | null; motif: string;
  statut: DemandeSolidaireStatut; created_at: string; detenu?: Detenu;
}
export interface CagnotteMouvement {
  id: number; type: CagnotteMouvementType; montant: number; description?: string | null;
  commande_id?: number | null; demande_solidaire_id?: number | null; utilisateur_id?: number | null; created_at: string;
}
export interface Livraison {
  id: number; commande_id: number; livreur_id: number; statut: LivraisonStatut;
  signature_url?: string | null; photo_url?: string | null; geo_latitude?: number | null; geo_longitude?: number | null;
  note_qualite?: number | null; commentaire_qualite?: string | null; livree_at?: string | null;
}
export interface Abonnement {
  id: number; utilisateur_id?: number | null; detenu_id?: number | null; prison_id?: number | null;
  type_abonnement: 'detenu' | 'cagnotte_solidaire'; formule: FormuleAbonnement;
  nombre_repas_total: number; repas_livres_count: number; prix_total: number;
  statut: 'actif' | 'termine' | 'annule'; date_debut: string; date_fin: string;
}
export interface CagnotteSolde { solde: number; total_contributions: number; total_depenses: number; repas_disponibles: number }
