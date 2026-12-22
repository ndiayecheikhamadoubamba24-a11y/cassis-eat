import { formatFCFA, PRODUIT_CATEGORIES, REGIMES, type Produit, type RegimeType } from '@cassis/shared'
import { useState } from 'react'
import { PageTitle } from '../App'
import { api } from '../api/client'
import { Badge, Button, Card, ErrorBox, Input, Loading, Modal, Select, Table, Td, useAction } from '../components/ui'
import { useApi } from '../lib/useApi'

type Form = Omit<Produit, 'id' | 'prix' | 'description' | 'image_url'> & { id?: number; prix: string; description: string; image_url: string }
const vide: Form = { type: 'repas', nom: '', description: '', prix: '', regime_compatible: ['normal'], image_url: '', actif: true }

export default function Produits() {
  const { data, error, loading, reload } = useApi<Produit[]>('/produits?tous=1')
  const [edit, setEdit] = useState<Form | null>(null)
  const action = useAction()

  const save = () => action.run(async () => {
    const body = { ...edit!, prix: Number(edit!.prix), image_url: edit!.image_url || null }
    await api(edit!.id ? `/produits/${edit!.id}` : '/produits', { method: edit!.id ? 'PUT' : 'POST', body })
    setEdit(null); await reload()
  })
  const toggleRegime = (r: RegimeType) => setEdit((e) => e && ({ ...e, regime_compatible: e.regime_compatible.includes(r) ? e.regime_compatible.filter((x) => x !== r) : [...e.regime_compatible, r] }))

  return (
    <>
      <PageTitle title="Catalogue produits" action={<Button onClick={() => setEdit({ ...vide })}>Nouveau produit</Button>} />
      <Card>
        <ErrorBox message={error} />
        {loading && !data ? <Loading /> : (
          <Table headers={['', 'Produit', 'Catégorie', 'Prix', 'Régimes', 'État', '']} empty={!data?.length}>
            {data?.map((p) => (
              <tr key={p.id}>
                <Td>{p.image_url && <img src={p.image_url} alt="" className="h-10 w-14 rounded-md object-cover" />}</Td>
                <Td><span className="font-medium">{p.nom}</span><span className="block text-xs text-slate-500">{p.description}</span></Td>
                <Td className="capitalize">{p.type}</Td>
                <Td className="font-semibold whitespace-nowrap">{formatFCFA(p.prix)}</Td>
                <Td><div className="flex gap-1">{p.regime_compatible.map((r) => <Badge key={r} tone={r === 'diabetique' ? 'blue' : 'gray'}>{r}</Badge>)}</div></Td>
                <Td>{p.actif ? <Badge tone="green">Actif</Badge> : <Badge tone="red">Inactif</Badge>}</Td>
                <Td><Button variant="ghost" onClick={() => setEdit({ ...p, prix: String(p.prix), description: p.description ?? '', image_url: p.image_url ?? '' })}>Modifier</Button></Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      {edit && (
        <Modal title={edit.id ? 'Modifier le produit' : 'Nouveau produit'} onClose={() => setEdit(null)}>
          <div className="space-y-3">
            <Input label="Nom" value={edit.nom} onChange={(e) => setEdit({ ...edit, nom: e.target.value })} />
            <Input label="Description" value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} />
            <div className="grid grid-cols-2 gap-3">
              <Select label="Catégorie" value={edit.type} onChange={(e) => setEdit({ ...edit, type: e.target.value as Form['type'] })}>
                {PRODUIT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
              <Input label="Prix (FCFA)" type="number" min={0} value={edit.prix} onChange={(e) => setEdit({ ...edit, prix: e.target.value })} />
            </div>
            <Input label="URL de l'image (https)" value={edit.image_url} onChange={(e) => setEdit({ ...edit, image_url: e.target.value })} />
            <div className="flex gap-4 text-sm">{REGIMES.map((r) => <label key={r} className="flex items-center gap-1.5"><input type="checkbox" checked={edit.regime_compatible.includes(r)} onChange={() => toggleRegime(r)} /> {r}</label>)}</div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={edit.actif} onChange={(e) => setEdit({ ...edit, actif: e.target.checked })} /> En vente</label>
            <ErrorBox message={action.error} />
            <Button onClick={save} loading={action.busy}>Enregistrer</Button>
          </div>
        </Modal>
      )}
    </>
  )
}
