/**
 * Tokens de couleur unifiés mobile + web, alignés sur le logo Cassis Eats.
 * Couleurs du logo : vert olive #566A35 et orange #EC781E.
 */
export const colors = {
  // Couleurs du logo
  olive: '#566A35',
  orange: '#EC781E',

  // Déclinaisons olive (fonds de l'app mobile, du plus clair au plus sombre)
  oliveCarte: '#4E6030', // cartes secondaires
  oliveFond: '#3C4A24', // fond principal
  oliveFonce: '#2E3A1B', // surfaces contrastées
  oliveHover: '#4A5C2D', // survol des boutons verts (web)
  sauge: '#B9CC8E', // accent clair : bordures actives, badges, icônes
  texteClairVert: '#D3DCBF', // texte secondaire sur fond olive

  // Déclinaisons orange
  orangeActif: '#C9610F', // état pressé / sélectionné
  or: '#FFD166', // accent chaleureux (solidarité)

  // Back-office sombre
  nuit: '#070A13',
  nuitPanneau: '#0B0F19',
  bordure: '#1E293B',
  bordureClaire: '#334155',

  // Fonctionnels
  wave: '#1DA1F2',
  erreur: '#E74C3C',
  alerte: '#E3427D',
  succes: '#2ECC71',
  blanc: '#FFFFFF',
  texte: '#333333',
  texteSecondaire: '#666666',
  gris: '#E8E8E8',
  inactif: '#8E8E93',
} as const;
export type ColorToken = keyof typeof colors;
