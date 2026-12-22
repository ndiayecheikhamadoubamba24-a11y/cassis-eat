import type { Detenu, Prison } from '@cassis/shared'
import { useState } from 'react'
import type { Me } from '../App'
import { PageTitle } from '../App'
import { api, qs } from '../api/client'
import { Badge, Button, Card, ErrorBox, Input, Loading, Modal, Select, StatutBadge, Table, Td, useAction } from '../components/ui'
import { useApi } from '../lib/useApi'

type Row = Detenu & { prison?: Prison }
const REGIMES: Record<string, string> = { normal: 'Normal', diabetique: 'Diabétique', autre: 'Autre' }

export default function Detenus({ me }: { me: Me }) {
  const [f, setF] = useState({ q: '', statut_verification: '', prison_id: '' })
  const { data, error, loading, reload } = useApi<Row[]>(`/detenus${qs(f)}`)
  const { data: prisons } = useApi<Prison[]>(me.role === 'admin' ? '/prisons' : null)
  const [verif, setVerif] = useState<Row | null>(null)
  const [creer, setCreer] = useState(false)
  const [form, setForm] = useState({ nom: '', numero_cellule: '', regime_alimentaire: 'normal', prison_id: String(me.prison_id ?? '') })
  const action = useAction()

  const verifier = (statut: 'verifie' | 'introuvable') => action.run(async () => {
    await api(`/detenus/${verif!.id}/verify`, { method: 'PUT', body: { statut_verification: statut, numero_cellule: form.numero_cellule || undefined, regime_alimentaire: form.regime_alimentaire } })
    setVerif(null); await reload()
  })
  const ajouter = () => action.run(async () => {
    await api('/detenus', { body: { ...form, prison_id: Number(form.prison_id) } })
    setCreer(false); await reload()
  })

  return (
    <>
      <PageTitle title="Détenus" subtitle={me.prison ? me.prison.nom : 'Tous les établissements'}
        action={<Button onClick={() => { setForm({ nom: '', numero_cellule: '', regime_alimentaire: 'normal', prison_id: String(me.prison_id ?? '') }); setCreer(true) }}>Ajouter un détenu</Button>} />
      <Card>
        <div className="mb-4 grid grid-cols-3 gap-3">
          <Input placeholder="Nom ou cellule…" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
          <Select value={f.statut_verification} onChange={(e) => setF({ ...f, statut_verification: e.target.value })}>
            <option value="">Toutes vérifications</option><option value="a_verifier">À vérifier</option><option value="verifie">Vérifiés</option><option value="introuvable">Introuvables</option>
          </Select>
          {prisons && (
            <Select value={f.prison_id} onChange={(e) => setF({ ...f, prison_id: e.target.value })}>
              <option value="">Toutes les prisons</option>{prisons.map((p) => <option key={p.id} value={p.id}>{p.nom}</option>)}
            </Select>
          )}
        </div>
        <ErrorBox message={error} />
        {loading && !data ? <Loading /> : (
          <Table headers={['Nom', 'Cellule', 'Prison', 'Régime', 'Vérification', '']} empty={!data?.length}>
            {data?.map((d) => (
              <tr key={d.id}>
                <Td className="font-medium">{d.nom}</Td>
                <Td>{d.numero_cellule || '—'}</Td>
                <Td className="text-xs">{d.prison?.nom}</Td>
                <Td>{d.regime_alimentaire ? <Badge tone={d.regime_alimentaire === 'diabetique' ? 'blue' : 'gray'}>{REGIMES[d.regime_alimentaire]}</Badge> : <span className="text-xs text-slate-600">Masqué</span>}</Td>
                <Td><StatutBadge statut={d.statut_verification} /></Td>
                <Td><Button variant="ghost" onClick={() => { setVerif(d); setForm({ ...form, numero_cellule: d.numero_cellule, regime_alimentaire: d.regime_alimentaire ?? 'normal' }) }}>Vérifier</Button></Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      {verif && (
        <Modal title={`Vérifier — ${verif.nom}`} onClose={() => setVerif(null)}>
          <div className="space-y-3">
            <Input label="Numéro de cellule" value={form.numero_cellule} onChange={(e) => setForm({ ...form, numero_cellule: e.target.value })} />
            <Select label="Régime alimentaire (donnée de santé confidentielle)" value={form.regime_alimentaire} onChange={(e) => setForm({ ...form, regime_alimentaire: e.target.value })}>
              {Object.entries(REGIMES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
            <ErrorBox message={action.error} />
            <div className="flex gap-2">
              <Button onClick={() => verifier('verifie')} loading={action.busy}>Présent et éligible</Button>
              <Button variant="danger" onClick={() => verifier('introuvable')} loading={action.busy}>Introuvable</Button>
            </div>
          </div>
        </Modal>
      )}
      {creer && (
        <Modal title="Nouveau détenu" onClose={() => setCreer(false)}>
          <div className="space-y-3">
            <Input label="Nom complet" value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} />
            <Input label="Numéro de cellule" value={form.numero_cellule} onChange={(e) => setForm({ ...form, numero_cellule: e.target.value })} />
            <Select label="Régime alimentaire" value={form.regime_alimentaire} onChange={(e) => setForm({ ...form, regime_alimentaire: e.target.value })}>
              {Object.entries(REGIMES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
            {prisons && (
              <Select label="Établissement" value={form.prison_id} onChange={(e) => setForm({ ...form, prison_id: e.target.value })}>
                <option value="">— Choisir —</option>{prisons.map((p) => <option key={p.id} value={p.id}>{p.nom}</option>)}
              </Select>
            )}
            <ErrorBox message={action.error} />
            <Button onClick={ajouter} loading={action.busy} disabled={!form.nom || !form.prison_id}>Créer</Button>
          </div>
        </Modal>
      )}
    </>
  )
}
