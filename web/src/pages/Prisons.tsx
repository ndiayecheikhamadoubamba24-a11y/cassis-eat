import type { Prison } from '@cassis/shared'
import { useState } from 'react'
import { PageTitle } from '../App'
import { api } from '../api/client'
import { Badge, Button, Card, ErrorBox, Input, Loading, Modal, Table, Td, useAction } from '../components/ui'
import { useApi } from '../lib/useApi'

const vide = { nom: '', ville: '', adresse: '', telephone: '', latitude: '', longitude: '', heure_limite_commande: '19:00', heure_livraison: '20:00', actif: true }

export default function Prisons() {
  const { data, error, loading, reload } = useApi<Prison[]>('/prisons?tous=1')
  const [edit, setEdit] = useState<(typeof vide & { id?: number }) | null>(null)
  const action = useAction()

  const save = () => action.run(async () => {
    const body = { ...edit!, latitude: Number(edit!.latitude), longitude: Number(edit!.longitude) }
    await api(edit!.id ? `/prisons/${edit!.id}` : '/prisons', { method: edit!.id ? 'PUT' : 'POST', body })
    setEdit(null); await reload()
  })

  return (
    <>
      <PageTitle title="Établissements" action={<Button onClick={() => setEdit({ ...vide })}>Nouvel établissement</Button>} />
      <Card>
        <ErrorBox message={error} />
        {loading && !data ? <Loading /> : (
          <Table headers={['Nom', 'Ville', 'GPS', 'Limite commande', 'Livraison', 'État', '']} empty={!data?.length}>
            {data?.map((p) => (
              <tr key={p.id}>
                <Td className="font-medium">{p.nom}</Td>
                <Td>{p.ville}</Td>
                <Td className="font-mono text-xs text-slate-400">{p.latitude.toFixed(4)}, {p.longitude.toFixed(4)}</Td>
                <Td>{p.heure_limite_commande}</Td>
                <Td>{p.heure_livraison}</Td>
                <Td>{p.actif ? <Badge tone="green">Actif</Badge> : <Badge tone="red">Inactif</Badge>}</Td>
                <Td><Button variant="ghost" onClick={() => setEdit({ ...vide, ...p, adresse: p.adresse ?? '', telephone: p.telephone ?? '', latitude: String(p.latitude), longitude: String(p.longitude) })}>Modifier</Button></Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      {edit && (
        <Modal title={edit.id ? 'Modifier l’établissement' : 'Nouvel établissement'} onClose={() => setEdit(null)}>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2"><Input label="Nom" value={edit.nom} onChange={(e) => setEdit({ ...edit, nom: e.target.value })} /></div>
            <Input label="Ville" value={edit.ville} onChange={(e) => setEdit({ ...edit, ville: e.target.value })} />
            <Input label="Téléphone" value={edit.telephone} onChange={(e) => setEdit({ ...edit, telephone: e.target.value })} />
            <div className="col-span-2"><Input label="Adresse" value={edit.adresse} onChange={(e) => setEdit({ ...edit, adresse: e.target.value })} /></div>
            <Input label="Latitude" value={edit.latitude} onChange={(e) => setEdit({ ...edit, latitude: e.target.value })} />
            <Input label="Longitude" value={edit.longitude} onChange={(e) => setEdit({ ...edit, longitude: e.target.value })} />
            <Input label="Heure limite" type="time" value={edit.heure_limite_commande} onChange={(e) => setEdit({ ...edit, heure_limite_commande: e.target.value })} />
            <Input label="Heure de livraison" type="time" value={edit.heure_livraison} onChange={(e) => setEdit({ ...edit, heure_livraison: e.target.value })} />
            <label className="col-span-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={edit.actif} onChange={(e) => setEdit({ ...edit, actif: e.target.checked })} /> Établissement actif</label>
          </div>
          <div className="mt-4 space-y-2"><ErrorBox message={action.error} /><Button onClick={save} loading={action.busy}>Enregistrer</Button></div>
        </Modal>
      )}
    </>
  )
}
