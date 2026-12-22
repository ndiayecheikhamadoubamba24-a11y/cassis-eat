import type { Prison, Produit } from '@cassis/shared';

/** Données de secours quand l'API est injoignable (lecture seule). */
export const FALLBACK_PRISONS: Prison[] = [
  [1, "Maison d'Arrêt et de Correction de Rebeuss", 'Dakar', 14.6678, -17.4372, '19:00', '20:00'],
  [2, "Maison d'Arrêt des Femmes de Rufisque", 'Rufisque', 14.7161, -17.2738, '19:00', '20:00'],
  [3, 'Camp Pénal de Liberté 6', 'Dakar', 14.7214, -17.4589, '19:00', '20:00'],
  [4, 'Quartier Spécial de Cap Manuel', 'Dakar', 14.6542, -17.4321, '19:00', '20:00'],
  [5, 'Centre de Réinsertion de Fort B (Hann)', 'Dakar', 14.7102, -17.432, '19:00', '20:00'],
  [6, "Maison d'Arrêt et de Correction de Thiès", 'Thiès', 14.7903, -16.926, '18:30', '19:30'],
  [7, "Maison d'Arrêt et de Correction de Saint-Louis", 'Saint-Louis', 16.0245, -16.5008, '18:00', '19:00'],
  [8, "Maison d'Arrêt et de Correction de Kaolack", 'Kaolack', 14.15, -16.0833, '18:00', '19:00'],
].map(([id, nom, ville, latitude, longitude, heure_limite_commande, heure_livraison]) => ({
  id, nom, ville, latitude, longitude, heure_limite_commande, heure_livraison, actif: true,
}) as Prison);

const img = (id: string) => `https://images.unsplash.com/photo-${id}?w=600&h=400&fit=crop`;
export const FALLBACK_PRODUITS: Produit[] = [
  { id: 1, type: 'repas', nom: 'Thiéboudienne', description: 'Riz au poisson et légumes frais', prix: 2500, regime_compatible: ['normal'], image_url: img('1604329760661-e71dc83f8f26'), actif: true },
  { id: 2, type: 'repas', nom: 'Poulet Yassa', description: 'Poulet mariné oignons-citron, riz blanc', prix: 2500, regime_compatible: ['normal', 'diabetique'], image_url: img('1598103442097-8b74394b95c6'), actif: true },
  { id: 3, type: 'repas', nom: 'Mafé', description: 'Ragoût sauce arachide et riz', prix: 2500, regime_compatible: ['normal'], image_url: img('1574484284002-952d92456975'), actif: true },
  { id: 4, type: 'repas', nom: 'Poisson grillé & légumes vapeur', description: 'Menu adapté aux diabétiques', prix: 3000, regime_compatible: ['normal', 'diabetique', 'autre'], image_url: img('1512621776951-a57141f2eefd'), actif: true },
  { id: 5, type: 'repas', nom: 'Sandwich complet', description: 'Pain, viande et crudités', prix: 1500, regime_compatible: ['normal'], image_url: img('1528735602780-2552fd46c7af'), actif: true },
  { id: 6, type: 'boisson', nom: 'Eau minérale 1,5 L', description: 'Bouteille scellée', prix: 500, regime_compatible: ['normal', 'diabetique', 'autre'], image_url: img('1548839140-29a749e1cf4d'), actif: true },
  { id: 7, type: 'boisson', nom: 'Jus de bissap', description: 'Sans sucre ajouté', prix: 800, regime_compatible: ['normal', 'diabetique'], image_url: img('1544145945-f90425340c7e'), actif: true },
  { id: 8, type: 'hygiene', nom: 'Kit hygiène', description: 'Savon, dentifrice et brosse à dents', prix: 3500, regime_compatible: ['normal', 'diabetique', 'autre'], image_url: img('1584305574647-0cc949a2bb9f'), actif: true },
  { id: 9, type: 'hygiene', nom: 'Savon', description: 'Pain de savon 200 g', prix: 500, regime_compatible: ['normal', 'diabetique', 'autre'], image_url: img('1600857544200-b2f666a9a2ec'), actif: true },
];
