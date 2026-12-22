import { formatFCFA } from '@cassis/shared'
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { PageTitle } from '../App'
import { Card, ErrorBox, Loading, Stat } from '../components/ui'
import { useApi } from '../lib/useApi'

interface Kpis {
  commandes_jour: number; repas_livres: number; escrow_en_attente: number; beneficiaires_servis: number
  demandes_en_attente: number; prisons_actives: number
  cagnotte: { solde: number; repas_disponibles: number }
  serie_30j: { jour: string; commandes: number; montant: number }[]
  par_prison: { nom: string; total: number }[]
}

const PIE = ['#1F8B4C', '#F28C28', '#64748B', '#78C0A8', '#FF6B35', '#4287F5', '#E3427D', '#A3C6BD']
const tooltip = { contentStyle: { background: '#0B0F19', border: '1px solid #1E293B', borderRadius: 8, fontSize: 12 } }

export default function Dashboard() {
  const { data, error, loading } = useApi<Kpis>('/kpis/dashboard')
  return (
    <>
      <PageTitle title="Tableau de bord" subtitle="Vue d'ensemble de l'activité" />
      <ErrorBox message={error} />
      {loading && !data ? <Loading /> : data && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
            <Stat label="Commandes du jour" value={data.commandes_jour} />
            <Stat label="Repas livrés" value={data.repas_livres} accent="text-emerald-300" />
            <Stat label="Solde cagnotte" value={formatFCFA(data.cagnotte.solde)} hint={`${data.cagnotte.repas_disponibles} repas disponibles`} accent="text-menthe" />
            <Stat label="Séquestre en attente" value={formatFCFA(data.escrow_en_attente)} accent="text-orange-social" />
            <Stat label="Bénéficiaires servis" value={data.beneficiaires_servis} hint={`${data.demandes_en_attente} demande(s) en attente`} />
            <Stat label="Prisons actives" value={data.prisons_actives} />
          </div>
          <div className="grid gap-6 xl:grid-cols-3">
            <Card title="Commandes — 30 derniers jours" className="xl:col-span-2">
              <div className="h-72">
                <ResponsiveContainer>
                  <AreaChart data={data.serie_30j}>
                    <defs>
                      <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#1F8B4C" stopOpacity={0.5} />
                        <stop offset="100%" stopColor="#1F8B4C" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#1E293B" vertical={false} />
                    <XAxis dataKey="jour" tickFormatter={(d: string) => d.slice(8)} stroke="#64748B" fontSize={11} />
                    <YAxis allowDecimals={false} stroke="#64748B" fontSize={11} />
                    <Tooltip {...tooltip} formatter={(v) => [v, 'Commandes']} />
                    <Area type="monotone" dataKey="commandes" stroke="#1F8B4C" strokeWidth={2} fill="url(#g)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card title="Répartition par prison">
              {data.par_prison.length === 0 ? <p className="py-20 text-center text-sm text-slate-500">Pas encore de commandes.</p> : (
                <>
                  <div className="h-52">
                    <ResponsiveContainer>
                      <PieChart>
                        <Pie data={data.par_prison} dataKey="total" nameKey="nom" innerRadius={50} outerRadius={80} stroke="#0B0F19">
                          {data.par_prison.map((_, i) => <Cell key={i} fill={PIE[i % PIE.length]} />)}
                        </Pie>
                        <Tooltip {...tooltip} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <ul className="mt-2 space-y-1 text-xs">
                    {data.par_prison.map((p, i) => (
                      <li key={p.nom} className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 truncate"><span className="h-2 w-2 shrink-0 rounded-full" style={{ background: PIE[i % PIE.length] }} />{p.nom}</span>
                        <span className="text-slate-400">{p.total}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </Card>
          </div>
        </div>
      )}
    </>
  )
}
