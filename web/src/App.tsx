import { BRAND, type Prison, type User } from '@cassis/shared'
import {
  BarChart3, Building2, ClipboardCheck, HandHeart, History, LogOut, Package, PiggyBank, ShieldCheck, ShoppingBag, Truck, Users, UserSquare2,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { api, setOnUnauthorized, token } from './api/client'
import { Button, ErrorBox, Input, useAction } from './components/ui'
import { tabsFor, type TabId } from './lib/tabs'
import Audit from './pages/Audit'
import Cagnotte from './pages/Cagnotte'
import Commandes from './pages/Commandes'
import Dashboard from './pages/Dashboard'
import Demandes from './pages/Demandes'
import Detenus from './pages/Detenus'
import Livraisons from './pages/Livraisons'
import Prisons from './pages/Prisons'
import Produits from './pages/Produits'
import Utilisateurs from './pages/Utilisateurs'
import Validation from './pages/Validation'

export type Me = User & { prison?: Prison | null }

const ICONS: Record<TabId, typeof BarChart3> = {
  dashboard: BarChart3, commandes: ShoppingBag, cagnotte: PiggyBank, demandes: HandHeart, detenus: UserSquare2,
  validation: ClipboardCheck, prisons: Building2, produits: Package, utilisateurs: Users, livraisons: Truck, audit: History,
}

const ROLE_LABEL: Record<string, string> = {
  admin: 'Administrateur', comptable: 'Comptable', representant_prison: 'Représentant prison', livreur: 'Livreur', utilisateur: 'Client',
}

function Logo() {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white p-1"><img src="/logo-mark.png" alt="" className="h-full w-full object-contain" /></span>
      <div>
        <p className="font-display text-base font-bold leading-tight">{BRAND.nom}</p>
        <p className="text-[11px] text-sauge">{BRAND.slogan}</p>
      </div>
    </div>
  )
}

function Login({ onLogin }: { onLogin: (u: Me) => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { busy, error, run, setError } = useAction()

  const submit = (e: FormEvent) => {
    e.preventDefault()
    void run(async () => {
      const res = await api<{ user: Me; token: string }>('/auth/login', { body: { email, password } })
      if (res.user.role === 'utilisateur') {
        setError("Le back-office est réservé aux collaborateurs. Utilisez l'application mobile.")
        return
      }
      token.set(res.token)
      onLogin(res.user)
    })
  }

  return (
    <div className="flex min-h-full items-center justify-center bg-[radial-gradient(ellipse_at_top,#566A3555,transparent_60%)] p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-2xl border border-bord bg-panneau p-7 animate-fade-in">
        <div className="rounded-xl bg-white px-6 py-3"><img src="/logo-full.png" alt="Cassis Eats — Nourrir avec dignité" className="mx-auto h-36 object-contain" /></div>
        <div>
          <h1 className="font-display text-lg font-semibold">Espace collaborateurs</h1>
          <p className="text-xs text-slate-400">{BRAND.sousTitre} — administration, comptabilité, établissements, livreurs.</p>
        </div>
        <Input label="E-mail" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Input label="Mot de passe" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        <ErrorBox message={error} />
        <Button type="submit" loading={busy} className="w-full py-2.5">Se connecter</Button>
      </form>
    </div>
  )
}

export default function App() {
  const [me, setMe] = useState<Me | null>(null)
  const [ready, setReady] = useState(false)
  const [tab, setTab] = useState<TabId | null>(null)

  useEffect(() => {
    setOnUnauthorized(() => { token.clear(); setMe(null) })
    if (!token.get()) { setReady(true); return }
    api<Me>('/auth/me').then(setMe).catch(() => token.clear()).finally(() => setReady(true))
  }, [])

  if (!ready) return null
  if (!me) return <Login onLogin={setMe} />

  const tabs = tabsFor(me.role)
  const current = tab && tabs.some((t) => t.id === tab) ? tab : tabs[0]?.id

  const logout = async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => {})
    token.clear()
    setMe(null)
    setTab(null)
  }

  return (
    <div className="flex min-h-full">
      <aside className="no-print sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-bord bg-panneau p-4">
        <Logo />
        <nav className="mt-8 flex-1 space-y-1">
          {tabs.map((t) => {
            const Icon = ICONS[t.id]
            const active = t.id === current
            return (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-bold transition ${active ? 'bg-olive text-white' : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'}`}>
                <Icon size={16} /> {t.label}
              </button>
            )
          })}
        </nav>
        <div className="rounded-xl border border-bord bg-nuit p-3">
          <p className="truncate text-sm font-semibold">{me.nom}</p>
          <p className="flex items-center gap-1 text-[11px] text-sauge"><ShieldCheck size={12} /> {ROLE_LABEL[me.role]}</p>
          {me.prison && <p className="mt-0.5 truncate text-[11px] text-slate-500">{me.prison.nom}</p>}
          <button onClick={logout} className="mt-2 flex items-center gap-1.5 text-xs text-slate-400 hover:text-alerte"><LogOut size={14} /> Déconnexion</button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-6 lg:p-8">
        {current === 'dashboard' && <Dashboard />}
        {current === 'commandes' && <Commandes me={me} />}
        {current === 'cagnotte' && <Cagnotte />}
        {current === 'demandes' && <Demandes />}
        {current === 'detenus' && <Detenus me={me} />}
        {current === 'validation' && <Validation />}
        {current === 'livraisons' && <Livraisons />}
        {current === 'prisons' && <Prisons />}
        {current === 'produits' && <Produits />}
        {current === 'utilisateurs' && <Utilisateurs />}
        {current === 'audit' && <Audit />}
      </main>
    </div>
  )
}

export function PageTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="no-print mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-2xl font-bold">{title}</h1>
        {subtitle && <p className="text-sm text-slate-400">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}
