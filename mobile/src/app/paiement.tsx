import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect } from 'react';

// Retour depuis la page de paiement (delicecarceral://paiement?ref=...) : ferme le navigateur
// et revient à l'écran de paiement, qui revérifie le statut auprès de l'API.
WebBrowser.maybeCompleteAuthSession();

export default function RetourPaiement() {
  useEffect(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, []);
  return null;
}
