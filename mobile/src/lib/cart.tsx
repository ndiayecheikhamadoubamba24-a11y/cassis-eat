import type { Detenu, Prison, Produit } from '@cassis/shared';
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

export type DetenuChoisi = Pick<Detenu, 'nom' | 'numero_cellule'> & { id?: number; regime_alimentaire?: Detenu['regime_alimentaire'] };

interface Cart {
  prison: Prison | null;
  detenu: DetenuChoisi | null;
  items: Record<number, { produit: Produit; quantite: number }>;
  total: number;
  count: number;
  setPrison: (p: Prison) => void;
  setDetenu: (d: DetenuChoisi) => void;
  add: (p: Produit, delta?: number) => void;
  reset: () => void;
}

const Ctx = createContext<Cart | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [prison, setPrisonState] = useState<Prison | null>(null);
  const [detenu, setDetenu] = useState<DetenuChoisi | null>(null);
  const [items, setItems] = useState<Cart['items']>({});

  const value = useMemo<Cart>(() => {
    const list = Object.values(items);
    return {
      prison, detenu, items,
      total: list.reduce((s, i) => s + i.produit.prix * i.quantite, 0),
      count: list.reduce((s, i) => s + i.quantite, 0),
      setPrison: (p) => {
        if (p.id !== prison?.id) { setDetenu(null); setItems({}); }
        setPrisonState(p);
      },
      setDetenu,
      add: (p, delta = 1) => setItems((cur) => {
        const q = Math.max(0, Math.min(20, (cur[p.id]?.quantite ?? 0) + delta));
        const next = { ...cur };
        if (q === 0) delete next[p.id];
        else next[p.id] = { produit: p, quantite: q };
        return next;
      }),
      reset: () => { setPrisonState(null); setDetenu(null); setItems({}); },
    };
  }, [prison, detenu, items]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useCart hors CartProvider');
  return c;
}
