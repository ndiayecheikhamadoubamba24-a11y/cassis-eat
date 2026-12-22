import { X } from 'lucide-react'
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'
import { useState } from 'react'

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

export function Card({ children, className, title, action }: { children: ReactNode; className?: string; title?: string; action?: ReactNode }) {
  return (
    <section className={cx('rounded-2xl border border-bord bg-panneau p-5 animate-fade-in', className)}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="font-display text-sm font-semibold text-slate-200">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'wave' | 'orange'
const variants: Record<Variant, string> = {
  primary: 'bg-humanitaire hover:bg-humanitaire-hover text-white',
  orange: 'bg-orange hover:bg-[#FF4500] text-white',
  secondary: 'bg-orange-social hover:bg-[#D67B20] text-white',
  ghost: 'bg-slate-800/60 hover:bg-slate-700 text-slate-200 border border-bord',
  danger: 'bg-[#3D1A2D] hover:bg-[#52223c] text-alerte border border-alerte/30',
  wave: 'bg-wave hover:bg-[#1A8CD8] text-white',
}

export function Button({ variant = 'primary', className, loading, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; loading?: boolean }) {
  return (
    <button
      {...props}
      disabled={props.disabled || loading}
      className={cx('inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50', variants[variant], className)}
    >
      {loading ? '…' : children}
    </button>
  )
}

export function Input({ label, className, ...props }: InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
  return (
    <label className="block text-xs text-slate-400">
      {label && <span className="mb-1 block font-medium">{label}</span>}
      <input {...props} className={cx('w-full rounded-lg border border-bord bg-nuit px-3 py-2 text-sm text-slate-100 outline-none focus:border-humanitaire', className)} />
    </label>
  )
}

export function Select({ label, children, className, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label?: string }) {
  return (
    <label className="block text-xs text-slate-400">
      {label && <span className="mb-1 block font-medium">{label}</span>}
      <select {...props} className={cx('w-full rounded-lg border border-bord bg-nuit px-3 py-2 text-sm text-slate-100 outline-none focus:border-humanitaire', className)}>
        {children}
      </select>
    </label>
  )
}

const tones = {
  green: 'bg-humanitaire/15 text-emerald-300 border-humanitaire/30',
  orange: 'bg-orange-social/15 text-orange-300 border-orange-social/30',
  red: 'bg-[#3D1A2D] text-alerte border-alerte/30',
  blue: 'bg-[#15233D] text-[#4287F5] border-[#4287F5]/30',
  gray: 'bg-slate-800 text-slate-300 border-slate-700',
  mint: 'bg-menthe/10 text-menthe border-menthe/30',
}
export type Tone = keyof typeof tones

export function Badge({ tone = 'gray', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={cx('inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap', tones[tone])}>{children}</span>
}

const STATUTS: Record<string, [string, Tone]> = {
  en_attente_paiement: ['Attente paiement', 'gray'], payee: ['Payée', 'blue'], en_preparation: ['En préparation', 'orange'],
  en_livraison: ['En livraison', 'mint'], livree: ['Livrée', 'green'], annulee: ['Annulée', 'red'],
  en_attente: ['En attente', 'orange'], financee: ['Financée', 'green'], rejetee: ['Rejetée', 'red'],
  a_verifier: ['À vérifier', 'orange'], verifie: ['Vérifié', 'green'], introuvable: ['Introuvable', 'red'],
  recuperee: ['Récupérée', 'mint'], a_valider: ['À valider', 'blue'], echec: ['Échec', 'red'],
  contribution: ['Contribution', 'green'], allocation: ['Allocation repas', 'orange'], depense: ['Dépense', 'red'],
}
export function StatutBadge({ statut }: { statut: string }) {
  const [label, tone] = STATUTS[statut] ?? [statut, 'gray']
  return <Badge tone={tone}>{label}</Badge>
}

export function Table({ headers, children, empty }: { headers: string[]; children: ReactNode; empty?: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-bord text-[11px] uppercase tracking-wide text-slate-500">
            {headers.map((h) => <th key={h} className="px-3 py-2 font-semibold">{h}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-bord/70">{children}</tbody>
      </table>
      {empty && <p className="py-10 text-center text-sm text-slate-500">Aucun élément.</p>}
    </div>
  )
}
export const Td = ({ children, className }: { children?: ReactNode; className?: string }) => <td className={cx('px-3 py-2.5 align-middle', className)}>{children}</td>

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-bord bg-panneau p-6 animate-slide-left" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-base font-semibold">{title}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white" aria-label="Fermer"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Stat({ label, value, hint, accent = 'text-white' }: { label: string; value: ReactNode; hint?: string; accent?: string }) {
  return (
    <div className="rounded-2xl border border-bord bg-panneau p-4 animate-fade-in">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className={cx('mt-1 font-display text-2xl font-bold', accent)}>{value}</p>
      {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
    </div>
  )
}

export function ErrorBox({ message }: { message: string | null }) {
  if (!message) return null
  return <p className="rounded-lg border border-alerte/30 bg-[#3D1A2D] px-3 py-2 text-xs text-alerte">{message}</p>
}

export function Loading() {
  return <p className="py-10 text-center text-sm text-slate-500">Chargement…</p>
}

/** Exécute une action async avec état de chargement + message d'erreur. */
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true)
    setError(null)
    try {
      await fn()
      return true
    } catch (e) {
      setError((e as Error).message)
      return false
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, run, setError }
}

export const fmtDate = (s?: string | null) => (s ? new Date(s).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '—')
