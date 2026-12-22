import { Redirect, useIsFocused } from 'expo-router';

/**
 * Panier vide dans le tunnel de commande : renvoie au choix de l'établissement.
 * Seul l'écran visible redirige ; les écrans du tunnel restés en arrière-plan n'affichent rien.
 * (Naviguer pendant l'affichage, avec router.replace, fait planter l'app.)
 */
export function RetourPrisons() {
  const focused = useIsFocused();
  return focused ? <Redirect href="/prisons" /> : null;
}
