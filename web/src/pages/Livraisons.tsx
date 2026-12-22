import { useState } from 'react'
import { PageTitle } from '../App'
import { api } from '../api/client'
import { Button, Card, ErrorBox, fmtDate, Loading, StatutBadge, Table, Td, useAction } from '../components/ui'
import { useApi } from '../lib/useApi'

interface Row { id: number; statut: string; livree_at: string | null; note_qualite: number | null; commande: { id: number; reference: string; statut: string; prison: { nom: string }; detenu: { nom: string; numero_cellule: string } } }

export default function Livraisons() {
  const [onglet, setOnglet] = useState<'cours' | 'historique'>('cours')
  const { data, error, loading, reload } = useApi<Row[]>(onglet === 'cours' ? '/livraisons?statut=en_attente,recuperee,a_valider' : '/livraisons?statut=livree,echec')
  const action = useAction()

  const prendre = (commandeId: number) => action.run(async () => {
    await api(`/commandes/${commandeId}/status`, { method: 'PUT', body: { statut: 'en_livraison' } })
    await reload()
  })

  return (
    <>
      <PageTitle title="Mes livraisons" subtitle="Les preuves (photo + signature) se déposent depuis l'application mobile livreur" />
      <div className="mb-4 flex gap-2">
        <Button variant={onglet === 'cours' ? 'primary' : 'ghost'} onClick={() => setOnglet('cours')}>En cours</Button>
        <Button variant={onglet === 'historique' ? 'primary' : 'ghost'} onClick={() => setOnglet('historique')}>Historique</Button>
      </div>
      <Card>
        <ErrorBox message={error ?? action.error} />
        {loading && !data ? <Loading /> : (
          <Table headers={['Commande', 'Prison', 'Détenu', 'Statut', 'Livrée le', '']} empty={!data?.length}>
            {data?.map((l) => (
              <tr key={l.id}>
                <Td className="font-mono text-xs">{l.commande.reference}</Td>
                <Td className="text-xs">{l.commande.prison.nom}</Td>
                <Td>{l.commande.detenu?.nom} <span className="text-xs text-slate-500">· {l.commande.detenu?.numero_cellule}</span></Td>
                <Td><StatutBadge statut={l.statut} /></Td>
                <Td className="text-xs text-slate-400">{fmtDate(l.livree_at)}</Td>
                <Td>{l.commande.statut === 'en_preparation' && <Button onClick={() => prendre(l.commande.id)} loading={action.busy}>Prendre en charge</Button>}</Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  )
}
