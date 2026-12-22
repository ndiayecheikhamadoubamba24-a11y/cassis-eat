import { anonymiser, commandeOuverte, COMMANDE_TRANSITIONS, haversineKm, prixAbonnement, waveUrl } from '@cassis/shared'
import { tabsFor } from '../lib/tabs'

describe('Onglets filtrés par rôle', () => {
  it('le représentant ne voit que détenus et validation', () => {
    expect(tabsFor('representant_prison').map((t) => t.id)).toEqual(['detenus', 'validation'])
  })
  it('le livreur ne voit que ses livraisons', () => {
    expect(tabsFor('livreur').map((t) => t.id)).toEqual(['livraisons'])
  })
  it('le comptable n’a pas accès à la gestion des utilisateurs ni des prisons', () => {
    const ids = tabsFor('comptable').map((t) => t.id)
    expect(ids).not.toContain('utilisateurs')
    expect(ids).not.toContain('prisons')
  })
  it('un client n’a aucun onglet', () => {
    expect(tabsFor('utilisateur')).toHaveLength(0)
  })
})

describe('Règles métier partagées', () => {
  it('tarifs abonnement', () => {
    expect(prixAbonnement(30)).toBe(67500)
    expect(prixAbonnement(15)).toBe(33750)
    expect(prixAbonnement(7)).toBe(15750)
    expect(prixAbonnement(3)).toBe(7500)
  })
  it('heure limite de commande', () => {
    expect(commandeOuverte('19:00', new Date(2026, 0, 1, 18, 59))).toBe(true)
    expect(commandeOuverte('19:00', new Date(2026, 0, 1, 19, 0))).toBe(false)
  })
  it('une commande livrée ou annulée est finale', () => {
    expect(COMMANDE_TRANSITIONS.livree).toEqual([])
    expect(COMMANDE_TRANSITIONS.annulee).toEqual([])
  })
  it('anonymisation et lien Wave', () => {
    expect(anonymiser('Babacar Ndiaye')).toBe('B. N***')
    expect(waveUrl(5500)).toContain('?amount=5500')
  })
  it('distance Rebeuss → Thiès ≈ 56 km', () => {
    expect(haversineKm(14.6678, -17.4372, 14.7903, -16.926)).toBeGreaterThan(50)
    expect(haversineKm(14.6678, -17.4372, 14.7903, -16.926)).toBeLessThan(60)
  })
})
