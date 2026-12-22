/** Tokens de couleur unifiés mobile + web (section 5.6 du cahier des charges). */
export const colors = {
  emeraude: '#145344', emeraudeFonce: '#0F3F33', emeraudeCarte: '#1D725F', menthe: '#78C0A8', texteClairVert: '#A3C6BD',
  vertHumanitaire: '#1F8B4C', vertHumanitaireHover: '#1A7540',
  orange: '#FF6B35', orangeActif: '#FF4500', orangeSocial: '#F28C28', or: '#FFD166',
  nuit: '#070A13', nuitPanneau: '#0B0F19', slate900: '#0F172A', bordure: '#1E293B', bordureClaire: '#334155',
  wave: '#1DA1F2', erreur: '#E74C3C', alerte: '#E3427D', succes: '#2ECC71',
  blanc: '#FFFFFF', texte: '#333333', texteSecondaire: '#666666', gris: '#E8E8E8', inactif: '#8E8E93',
} as const;
export type ColorToken = keyof typeof colors;
