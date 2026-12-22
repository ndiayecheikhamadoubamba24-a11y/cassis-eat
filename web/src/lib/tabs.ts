import type { UserRole } from '@cassis/shared'

export type TabId = 'dashboard' | 'commandes' | 'cagnotte' | 'demandes' | 'detenus' | 'validation' | 'prisons' | 'produits' | 'utilisateurs' | 'livraisons' | 'audit'

export const TABS: { id: TabId; label: string; roles: UserRole[] }[] = [
  { id: 'dashboard', label: 'Tableau de bord', roles: ['admin', 'comptable'] },
  { id: 'commandes', label: 'Commandes', roles: ['admin', 'comptable'] },
  { id: 'cagnotte', label: 'Cagnotte', roles: ['admin', 'comptable'] },
  { id: 'demandes', label: 'Demandes solidaires', roles: ['admin', 'comptable'] },
  { id: 'detenus', label: 'Détenus', roles: ['admin', 'representant_prison'] },
  { id: 'validation', label: 'Validation remises', roles: ['representant_prison', 'admin'] },
  { id: 'livraisons', label: 'Mes livraisons', roles: ['livreur'] },
  { id: 'prisons', label: 'Prisons', roles: ['admin'] },
  { id: 'produits', label: 'Produits', roles: ['admin'] },
  { id: 'utilisateurs', label: 'Utilisateurs', roles: ['admin'] },
  { id: 'audit', label: "Journal d'audit", roles: ['admin', 'comptable'] },
]

export const tabsFor = (role: UserRole) => TABS.filter((t) => t.roles.includes(role))
