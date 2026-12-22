import { formatFCFA, type CagnotteMouvement, type CagnotteSolde } from '@cassis/shared'
import { Printer } from 'lucide-react'
import { useState } from 'react'
import { PageTitle } from '../App'
import { api, qs } from '../api/client'
import { Button, Card, ErrorBox, fmtDate, Input, Loading, Modal, Select, Stat, StatutBadge, Table, Td, useAction } from '../components/ui'
import { useApi } from '../lib/useApi'

const SEUIL_ALERTE = 25000

export default function Cagnotte() {
  const [f, setF] = useState({ type: '', du: '', au: '' })
  const solde = useApi<CagnotteSolde>('/cagnotte/solde')
  const mvts = useApi<CagnotteMouvement[]>(`/cagnotte/mouvements${qs(f)}`)
  const [depense, setDepense] = useState(false)
  const [form, setForm] = useState({ montant: '', description: '' })
  const action = useAction()

  const enregistrer = () => action.run(async () => {
    await api('/cagnotte/depense', { body: { montant: Number(form.montant), description: form.description } })
    setDepense(false); setForm({ montant: '', description: '' })
    await Promise.all([solde.reload(), mvts.reload()])
  })

  return (
    <>
      <PageTitle title="Cagnotte solidaire" subtitle="Grand livre en écriture seule — aucune ligne ne peut être modifiée ou supprimée"
        action={<div className="flex gap-2"><Button variant="ghost" onClick={() => setDepense(true)}>Enregistrer une dépense</Button><Button variant="ghost" onClick={() => window.print()}><Printer size={14} /> Rapport PDF</Button></div>} />
      <div className="print:block hidden mb-4"><h1 className="text-xl font-bold">Rapport cagnotte — Cassis Eats</h1><p>Édité le {new Date().toLocaleString('fr-FR')}</p></div>
      {solde.data && (
        <div className="mb-6 grid gap-4 md:grid-cols-4">
          <Stat label="Solde net" value={formatFCFA(solde.data.solde)} accent={solde.data.solde < SEUIL_ALERTE ? 'text-alerte' : 'text-menthe'}
            hint={solde.data.solde < SEUIL_ALERTE ? `⚠ Sous le seuil d'alerte (${formatFCFA(SEUIL_ALERTE)})` : undefined} />
          <Stat label="Repas finançables" value={solde.data.repas_disponibles} hint="à 2 500 FCFA / repas" />
          <Stat label="Total contributions" value={formatFCFA(solde.data.total_contributions)} accent="text-emerald-300" />
          <Stat label="Total sorties" value={formatFCFA(solde.data.total_depenses)} accent="text-orange-social" />
        </div>
      )}
      <Card title="Mouvements">
        <div className="no-print mb-4 grid grid-cols-3 gap-3">
          <Select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>
            <option value="">Tous les types</option><option value="contribution">Contributions</option><option value="allocation">Allocations repas</option><option value="depense">Dépenses</option>
          </Select>
          <Input type="date" value={f.du} onChange={(e) => setF({ ...f, du: e.target.value })} />
          <Input type="date" value={f.au} onChange={(e) => setF({ ...f, au: e.target.value })} />
        </div>
        <ErrorBox message={mvts.error} />
        {mvts.loading && !mvts.data ? <Loading /> : (
          <Table headers={['Date', 'Type', 'Description', 'Paiement', 'Montant']} empty={!mvts.data?.length}>
            {mvts.data?.map((m) => (
              <tr key={m.id}>
                <Td className="text-xs text-slate-400">{fmtDate(m.created_at)}</Td>
                <Td><StatutBadge statut={m.type} /></Td>
                <Td className="text-xs">{m.description ?? '—'}</Td>
                <Td className="text-xs">{(m as { mode_paiement?: string }).mode_paiement ?? '—'}</Td>
                <Td className={`font-semibold ${m.type === 'contribution' ? 'text-emerald-300' : 'text-orange-social'}`}>
                  {m.type === 'contribution' ? '+' : '−'} {formatFCFA(m.montant)}
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      {depense && (
        <Modal title="Nouvelle dépense" onClose={() => setDepense(false)}>
          <div className="space-y-3">
            <Input label="Montant (FCFA)" type="number" min={1} value={form.montant} onChange={(e) => setForm({ ...form, montant: e.target.value })} />
            <Input label="Justification" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <p className="text-[11px] text-slate-500">Une dépense enregistrée est définitive et tracée dans le journal d'audit.</p>
            <ErrorBox message={action.error} />
            <Button onClick={enregistrer} loading={action.busy} disabled={!form.montant || !form.description}>Enregistrer</Button>
          </div>
        </Modal>
      )}
    </>
  )
}
