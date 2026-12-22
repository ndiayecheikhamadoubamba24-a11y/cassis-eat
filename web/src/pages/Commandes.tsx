import { formatFCFA, type Commande, type Prison, type User } from '@cassis/shared'
import { useState } from 'react'
import type { Me } from '../App'
import { PageTitle } from '../App'
import { api, qs } from '../api/client'
import { Badge, Button, Card, ErrorBox, fmtDate, Input, Loading, Modal, Select, StatutBadge, Table, Td, useAction } from '../components/ui'
import { useApi } from '../lib/useApi'

type Row = Commande & { lignes: { quantite: number; produit: { nom: string } }[]; livreur?: { nom: string } | null }

export default function Commandes({ me }: { me: Me }) {
  const [f, setF] = useState({ statut: '', type: '', prison_id: '', q: '' })
  const { data, error, loading, reload } = useApi<Row[]>(`/commandes${qs({ statut: f.statut, type: f.type, prison_id: f.prison_id })}`)
  const { data: prisons } = useApi<Prison[]>('/prisons')
  const { data: livreurs } = useApi<User[]>(me.role === 'admin' ? '/utilisateurs?role=livreur' : null)
  const [sel, setSel] = useState<Row | null>(null)
  const [livreurId, setLivreurId] = useState('')
  const action = useAction()

  const rows = (data ?? []).filter((c) => !f.q || `${c.reference} ${c.detenu?.nom ?? ''}`.toLowerCase().includes(f.q.toLowerCase()))

  const changer = (statut: string) => action.run(async () => {
    await api(`/commandes/${sel!.id}/status`, { method: 'PUT', body: { statut, livreur_id: livreurId ? Number(livreurId) : undefined } })
    setSel(null); await reload()
  })
  const escrow = () => action.run(async () => { await api(`/commandes/${sel!.id}/escrow`, { method: 'POST' }); setSel(null); await reload() })

  return (
    <>
      <PageTitle title="Commandes" subtitle="Suivi, assignation des livreurs et séquestre" />
      <Card>
        <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Input placeholder="Référence ou détenu…" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
          <Select value={f.statut} onChange={(e) => setF({ ...f, statut: e.target.value })}>
            <option value="">Tous les statuts</option>
            {['en_attente_paiement', 'payee', 'en_preparation', 'en_livraison', 'livree', 'annulee'].map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </Select>
          <Select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>
            <option value="">Standard + solidaire</option><option value="standard">Standard</option><option value="solidaire">Solidaire</option>
          </Select>
          <Select value={f.prison_id} onChange={(e) => setF({ ...f, prison_id: e.target.value })}>
            <option value="">Toutes les prisons</option>
            {prisons?.map((p) => <option key={p.id} value={p.id}>{p.nom}</option>)}
          </Select>
        </div>
        <ErrorBox message={error} />
        {loading && !data ? <Loading /> : (
          <Table headers={['Référence', 'Date', 'Détenu', 'Prison', 'Montant', 'Type', 'Statut', 'Séquestre', '']} empty={rows.length === 0}>
            {rows.map((c) => (
              <tr key={c.id} className="hover:bg-slate-800/30">
                <Td className="font-mono text-xs">{c.reference}</Td>
                <Td className="text-xs text-slate-400">{fmtDate(c.created_at)}</Td>
                <Td>{c.detenu?.nom}<span className="block text-[11px] text-slate-500">Cellule {c.detenu?.numero_cellule || '—'}</span></Td>
                <Td className="text-xs">{c.prison?.nom}</Td>
                <Td className="font-semibold whitespace-nowrap">{formatFCFA(c.montant_total)}</Td>
                <Td>{c.type === 'solidaire' ? <Badge tone="mint">Solidaire</Badge> : <Badge>Standard</Badge>}</Td>
                <Td><StatutBadge statut={c.statut} /></Td>
                <Td>{c.escrow_libere ? <Badge tone="green">Libéré</Badge> : <Badge tone="orange">Bloqué</Badge>}</Td>
                <Td><Button variant="ghost" onClick={() => { setSel(c); setLivreurId(String(c.livreur_id ?? '')); action.setError(null) }}>Gérer</Button></Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      {sel && (
        <Modal title={`Commande ${sel.reference}`} onClose={() => setSel(null)}>
          <div className="space-y-3 text-sm">
            <p className="flex items-center gap-2">Statut : <StatutBadge statut={sel.statut} /></p>
            <p>Mode de paiement : <b>{sel.mode_paiement}</b></p>
            <ul className="rounded-lg border border-bord p-3 text-xs">
              {sel.lignes?.map((l, i) => <li key={i}>{l.quantite} × {l.produit?.nom}</li>)}
              {!sel.lignes?.length && <li>Repas solidaire financé par la cagnotte</li>}
            </ul>
            {me.role === 'admin' && livreurs && ['payee', 'en_preparation'].includes(sel.statut) && (
              <Select label="Livreur assigné" value={livreurId} onChange={(e) => setLivreurId(e.target.value)}>
                <option value="">— Choisir —</option>
                {livreurs.filter((l) => l.actif).map((l) => <option key={l.id} value={l.id}>{l.nom}</option>)}
              </Select>
            )}
            {me.role === 'comptable' && sel.livreur && <p>Livreur : {sel.livreur.nom}</p>}
            <ErrorBox message={action.error} />
            <div className="flex flex-wrap gap-2 pt-2">
              {sel.statut === 'en_attente_paiement' && me.role === 'admin' && <Button onClick={() => changer('payee')} loading={action.busy}>Marquer payée</Button>}
              {sel.statut === 'payee' && me.role === 'admin' && <Button onClick={() => changer('en_preparation')} loading={action.busy} disabled={!livreurId}>Lancer la préparation</Button>}
              {sel.statut === 'en_preparation' && me.role === 'admin' && <Button variant="secondary" onClick={() => changer('en_livraison')} loading={action.busy}>Remettre au livreur</Button>}
              {['en_attente_paiement', 'payee'].includes(sel.statut) && <Button variant="danger" onClick={() => changer('annulee')} loading={action.busy}>Annuler / rembourser</Button>}
              {sel.statut === 'livree' && !sel.escrow_libere && <Button variant="orange" onClick={escrow} loading={action.busy}>Libérer le séquestre</Button>}
            </div>
            <p className="text-[11px] text-slate-500">La livraison finale est confirmée par le représentant de l'établissement (onglet Validation), ce qui libère automatiquement le séquestre.</p>
          </div>
        </Modal>
      )}
    </>
  )
}
