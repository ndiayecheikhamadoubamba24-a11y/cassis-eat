import type { DemandeSolidaire, Prison } from '@cassis/shared'
import { useState } from 'react'
import { PageTitle } from '../App'
import { api, qs } from '../api/client'
import { Badge, Button, Card, ErrorBox, fmtDate, Loading, Select, StatutBadge, Table, Td, useAction } from '../components/ui'
import { useApi } from '../lib/useApi'

type Row = DemandeSolidaire & { origine: string; detenu: { nom: string; numero_cellule: string; statut_verification: string; prison?: Prison } }

export default function Demandes() {
  const [statut, setStatut] = useState('en_attente')
  const { data, error, loading, reload } = useApi<Row[]>(`/demandes-solidaires${qs({ statut })}`)
  const action = useAction()

  const agir = (id: number, quoi: 'finance' | 'reject') => action.run(async () => {
    if (quoi === 'reject' && !confirm('Rejeter cette demande ?')) return
    await api(`/demandes-solidaires/${id}/${quoi}`, { method: 'POST' })
    await reload()
  })

  return (
    <>
      <PageTitle title="Demandes solidaires" subtitle="Financer un repas (2 500 FCFA) depuis la cagnotte ou rejeter la demande" />
      <Card action={
        <Select value={statut} onChange={(e) => setStatut(e.target.value)} className="w-44">
          <option value="en_attente">En attente</option><option value="financee">Financées</option><option value="rejetee">Rejetées</option><option value="">Toutes</option>
        </Select>}>
        <ErrorBox message={error ?? action.error} />
        {loading && !data ? <Loading /> : (
          <Table headers={['Date', 'Bénéficiaire', 'Prison', 'Vérification', 'Origine', 'Motif', 'Statut', '']} empty={!data?.length}>
            {data?.map((d) => (
              <tr key={d.id}>
                <Td className="text-xs text-slate-400">{fmtDate(d.created_at)}</Td>
                <Td>{d.detenu.nom}<span className="block text-[11px] text-slate-500">Cellule {d.detenu.numero_cellule || '—'}</span></Td>
                <Td className="text-xs">{d.detenu.prison?.nom}</Td>
                <Td><StatutBadge statut={d.detenu.statut_verification} /></Td>
                <Td><Badge tone={d.origine === 'signalement' ? 'blue' : 'gray'}>{d.origine === 'signalement' ? 'Signalement' : 'Demande'}</Badge></Td>
                <Td className="max-w-xs text-xs text-slate-300">{d.motif}</Td>
                <Td><StatutBadge statut={d.statut} /></Td>
                <Td>
                  {d.statut === 'en_attente' && (
                    <div className="flex gap-2">
                      <Button onClick={() => agir(d.id, 'finance')} disabled={action.busy || d.detenu.statut_verification === 'introuvable'}>Financer</Button>
                      <Button variant="danger" onClick={() => agir(d.id, 'reject')} disabled={action.busy}>Rejeter</Button>
                    </div>
                  )}
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  )
}
