import { useState } from 'react'
import { PageTitle } from '../App'
import { qs } from '../api/client'
import { Badge, Card, ErrorBox, fmtDate, Input, Loading, Table, Td } from '../components/ui'
import { useApi } from '../lib/useApi'

interface Log { id: number; action: string; cible_table: string | null; cible_id: string | null; details: Record<string, unknown> | null; ip_address: string | null; created_at: string; user_nom: string | null; user_role: string | null }

export default function Audit() {
  const [action, setAction] = useState('')
  const { data, error, loading } = useApi<Log[]>(`/audit-logs${qs({ action })}`)
  return (
    <>
      <PageTitle title="Journal d'audit" subtitle="Traces inaltérables des actions sensibles" />
      <Card action={<Input placeholder="Filtrer (ex. commande, cagnotte)…" value={action} onChange={(e) => setAction(e.target.value)} />}>
        <ErrorBox message={error} />
        {loading && !data ? <Loading /> : (
          <Table headers={['Date', 'Utilisateur', 'Action', 'Cible', 'Détails', 'IP']} empty={!data?.length}>
            {data?.map((l) => (
              <tr key={l.id}>
                <Td className="text-xs text-slate-400">{fmtDate(l.created_at)}</Td>
                <Td className="text-xs">{l.user_nom ?? 'Système'}<span className="block text-slate-500">{l.user_role}</span></Td>
                <Td><Badge tone="mint">{l.action}</Badge></Td>
                <Td className="font-mono text-xs">{l.cible_table}#{l.cible_id}</Td>
                <Td className="max-w-xs truncate font-mono text-[11px] text-slate-400">{l.details ? JSON.stringify(l.details) : ''}</Td>
                <Td className="font-mono text-xs text-slate-500">{l.ip_address}</Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  )
}
