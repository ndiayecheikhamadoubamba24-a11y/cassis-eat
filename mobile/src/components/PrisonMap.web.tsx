import type { Prison } from '@cassis/shared';
import { createElement, useEffect } from 'react';
import { leafletHtml } from './leafletHtml';

export default function PrisonMap({ prisons, position, onSelect }: { prisons: Prison[]; position?: { lat: number; lng: number } | null; onSelect: (id: number) => void }) {
  useEffect(() => {
    const h = (e: MessageEvent) => {
      try {
        const msg = typeof e.data === 'string' ? JSON.parse(e.data) : null;
        if (msg?.type === 'prison') onSelect(Number(msg.id));
      } catch {}
    };
    window.addEventListener('message', h);
    return () => window.removeEventListener('message', h);
  }, [onSelect]);
  return createElement('iframe', { srcDoc: leafletHtml(prisons, position), style: { flex: 1, border: 0, borderRadius: 18, width: '100%', height: '100%' }, title: 'Carte des établissements' });
}
