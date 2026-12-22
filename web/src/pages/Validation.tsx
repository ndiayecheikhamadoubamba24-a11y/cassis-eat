import type { Livraison } from '@cassis/shared'
import { Star } from 'lucide-react'
import { useEffect, useState } from 'react'
import { PageTitle } from '../App'
import { api, token } from '../api/client'
import { Badge, Button, Card, ErrorBox, fmtDate, Input, Loading, Modal, StatutBadge, useAction } from '../components/ui'
import { useApi } from '../lib/useApi'

type Row = Livraison & { a_preuves: boolean; commande: { reference: string; prison: { nom: string }; detenu: { nom: string; numero_cellule: string; regime_alimentaire: string | null }; lignes: { quantite: number; produit: { nom: string } }[] } }

/** Charge une preuve protégée (Bearer) et l'affiche via un blob local. */
function Preuve({ id, type }: { id: number; type: 'photo' | 'signature' }) {
  const [src, setSrc] = useState<string | null>(null)
  useEffect(() => {
    let url: string | null = null
    fetch(`/api/livraisons/${id}/preuve/${type}`, { headers: { Authorization: `Bearer ${token.get()}` } })
      .then((r) => (r.ok ? r.blob() : null))
      .then((b) => { if (b) { url = URL.createObjectURL(b); setSrc(url) } })
    return () => { if (url) URL.revokeObjectURL(url) }
  }, [id, type])
  return src ? <img src={src} alt={type} className="h-40 w-full rounded-lg border border-bord bg-white object-contain" /> : <div className="h-40 rounded-lg border border-bord bg-nuit" />
}

export default function Validation() {
  const { data, error, loading, reload } = useApi<Row[]>('/livraisons?statut=a_valider,recuperee,en_attente')
  const [sel, setSel] = useState<Row | null>(null)
  const [note, setNote] = useState(5)
  const [commentaire, setCommentaire] = useState('')
  const action = useAction()

  const valider = (accepte: boolean) => action.run(async () => {
    await api(`/livraisons/${sel!.id}/valider`, { body: { accepte, note_qualite: accepte ? note : null, commentaire_qualite: commentaire || null } })
    setSel(null); setCommentaire(''); await reload()
  })

  return (
    <>
      <PageTitle title="Validation des remises" subtitle="Confirmez la remise physique en cellule — cela libère le paiement (séquestre)" />
      <ErrorBox message={error} />
      {loading && !data ? <Loading /> : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data?.length === 0 && <Card><p className="text-sm text-slate-500">Aucune livraison en cours pour votre établissement.</p></Card>}
          {data?.map((l) => (
            <Card key={l.id}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-xs text-slate-400">{l.commande.reference}</p>
                  <p className="font-semibold">{l.commande.detenu?.nom}</p>
                  <p className="text-xs text-slate-400">Cellule {l.commande.detenu?.numero_cellule || '—'}</p>
                </div>
                <StatutBadge statut={l.statut} />
              </div>
              {l.commande.detenu?.regime_alimentaire === 'diabetique' && <div className="mt-2"><Badge tone="blue">🩺 Régime diabétique</Badge></div>}
              <ul className="mt-3 text-xs text-slate-300">{l.commande.lignes.map((x, i) => <li key={i}>{x.quantite} × {x.produit.nom}</li>)}</ul>
              <Button className="mt-4 w-full" disabled={l.statut !== 'a_valider'} onClick={() => setSel(l)}>
                {l.statut === 'a_valider' ? 'Contrôler les preuves' : 'En attente du livreur'}
              </Button>
            </Card>
          ))}
        </div>
      )}
      {sel && (
        <Modal title={`Remise — ${sel.commande.reference}`} onClose={() => setSel(null)}>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div><p className="mb-1 text-xs text-slate-400">Photo de dépôt</p><Preuve id={sel.id} type="photo" /></div>
              <div><p className="mb-1 text-xs text-slate-400">Signature</p><Preuve id={sel.id} type="signature" /></div>
            </div>
            {sel.geo_latitude && <p className="text-xs text-slate-400">Position GPS : {sel.geo_latitude.toFixed(4)}, {sel.geo_longitude?.toFixed(4)} · {fmtDate(sel.livree_at)}</p>}
            <div>
              <p className="mb-1 text-xs text-slate-400">Qualité du repas</p>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} onClick={() => setNote(n)} aria-label={`${n} étoiles`}>
                    <Star size={24} className={n <= note ? 'fill-orange-social text-orange-social' : 'text-slate-600'} />
                  </button>
                ))}
              </div>
            </div>
            <Input label="Commentaire (facultatif)" value={commentaire} onChange={(e) => setCommentaire(e.target.value)} />
            <ErrorBox message={action.error} />
            <div className="flex gap-2">
              <Button onClick={() => valider(true)} loading={action.busy}>Remise effectuée</Button>
              <Button variant="danger" onClick={() => valider(false)} loading={action.busy}>Refuser</Button>
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}
