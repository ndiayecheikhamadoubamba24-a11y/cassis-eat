import type { Prison } from '@cassis/shared';
import { WebView } from 'react-native-webview';
import { leafletHtml } from './leafletHtml';

export default function PrisonMap({ prisons, position, onSelect }: { prisons: Prison[]; position?: { lat: number; lng: number } | null; onSelect: (id: number) => void }) {
  return (
    <WebView
      originWhitelist={['*']}
      source={{ html: leafletHtml(prisons, position) }}
      style={{ flex: 1, borderRadius: 18 }}
      onMessage={(e) => {
        try {
          const msg = JSON.parse(e.nativeEvent.data);
          if (msg.type === 'prison') onSelect(Number(msg.id));
        } catch {}
      }}
    />
  );
}
