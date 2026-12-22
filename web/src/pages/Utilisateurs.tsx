import { USER_ROLES, type Prison, type User } from '@cassis/shared'
import { Copy } from 'lucide-react'
import { useState } from 'react'
import { PageTitle } from '../App'
import { api, qs, token } from '../api/client'
import { Badge, Button, Card, ErrorBox, Input, Loading, Modal, Select, Table, Td, useAction } from '../components/ui'
import { useApi } from '../lib/useApi'

type Row = User & { prison?: Prison | null; a_piece_identite: boolean }

export default function Utilisateurs() {
  const [f, setF] = useState({ role: '', q: '' })
  const { data, error, loading, reload } = useApi<Row[]>(`/utilisateurs${qs(f)}`)
  const { data: prisons } = useApi<Prison[]>('/prisons')
  const [creer, setCreer] = useState(false)
  const [form, setForm] = useState({ nom: '', email: '', telephone: '', role: 'livreur', prison_id: '' })
  const [mdp, setMdp] = useState<string | null>(null)
  const action = useAction()

  const ajouter = () => action.run(async () => {
    const res = await api<{ mot_de_passe: string }>('/utilisateurs', { body: { ...form, prison_id: form.prison_id ? Number(form.prison_id) : null } })
    setCreer(false); setMdp(res.mot_de_passe); await reload()
  })
  const basculer = (u: Row) => action.run(async () => { await api(`/utilisateurs/${u.id}`, { method: 'PUT', body: { actif: !u.actif } }); await reload() })
  const voirCni = async (u: Row) => {
    const r = await fetch(`/api/utilisateurs/${u.id}/piece-identite`, { headers: { Authorization: `Bearer ${token.get()}` } })
    if (r.ok) window.open(URL.createObjectURL(await r.blob()), '_blank')
  }

  return (
    <>
      <PageTitle title="Utilisateurs" action={<Button onClick={() => setCreer(true)}>Créer un collaborateur</Button>} />
      <Card>
        <div className="mb-4 grid grid-cols-2 gap-3">
          <Input placeholder="Nom ou e-mail…" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
          <Select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>
            <option value="">Tous les rôles</option>{USER_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
          </Select>
        </div>
        <ErrorBox message={error ?? action.error} />
        {loading && !data ? <Loading /> : (
          <Table headers={['Nom', 'Contact', 'Rôle', 'Prison', 'CNI', 'État', '']} empty={!data?.length}>
            {data?.map((u) => (
              <tr key={u.id}>
                <Td className="font-medium">{u.nom}</Td>
                <Td className="text-xs">{u.email ?? '—'}<span className="block text-slate-500">{u.telephone}{u.telephone_verifie && ' ✓'}</span></Td>
                <Td><Badge tone={u.role === 'admin' ? 'red' : u.role === 'utilisateur' ? 'gray' : 'mint'}>{u.role}</Badge></Td>
                <Td className="text-xs">{u.prison?.nom ?? '—'}</Td>
                <Td>{u.a_piece_identite ? <button className="text-xs text-wave underline" onClick={() => voirCni(u)}>Consulter</button> : <span className="text-xs text-slate-600">—</span>}</Td>
                <Td>{u.actif ? <Badge tone="green">Actif</Badge> : <Badge tone="red">Désactivé</Badge>}</Td>
                <Td><Button variant={u.actif ? 'danger' : 'ghost'} onClick={() => basculer(u)}>{u.actif ? 'Désactiver' : 'Réactiver'}</Button></Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      {creer && (
        <Modal title="Nouveau collaborateur" onClose={() => setCreer(false)}>
          <div className="space-y-3">
            <Input label="Nom" value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} />
            <Input label="E-mail" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Input label="Téléphone" value={form.telephone} onChange={(e) => setForm({ ...form, telephone: e.target.value })} />
            <Select label="Rôle" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              {USER_ROLES.filter((r) => r !== 'utilisateur').map((r) => <option key={r} value={r}>{r}</option>)}
            </Select>
            {form.role === 'representant_prison' && (
              <Select label="Établissement" value={form.prison_id} onChange={(e) => setForm({ ...form, prison_id: e.target.value })}>
                <option value="">— Choisir —</option>{prisons?.map((p) => <option key={p.id} value={p.id}>{p.nom}</option>)}
              </Select>
            )}
            <ErrorBox message={action.error} />
            <Button onClick={ajouter} loading={action.busy}>Créer et générer le mot de passe</Button>
          </div>
        </Modal>
      )}
      {mdp && (
        <Modal title="Mot de passe généré" onClose={() => setMdp(null)}>
          <p className="mb-3 text-sm text-slate-300">Transmettez ce mot de passe au collaborateur par un canal sûr. Il ne sera plus affiché.</p>
          <div className="flex items-center gap-2 rounded-lg border border-bord bg-nuit p-3 font-mono">
            <span className="flex-1">{mdp}</span>
            <Button variant="ghost" onClick={() => navigator.clipboard.writeText(mdp)}><Copy size={14} /> Copier</Button>
          </div>
        </Modal>
      )}
    </>
  )
}
