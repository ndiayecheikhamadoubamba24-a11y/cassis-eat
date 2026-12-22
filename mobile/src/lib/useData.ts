import { useCallback, useEffect, useState } from 'react';
import { apiOr } from '../api/client';

export function useData<T>(path: string, fallback: T) {
  const [data, setData] = useState<T>(fallback);
  const [offline, setOffline] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const r = await apiOr<T>(path, fallback);
      setData(r.data);
      setOffline(r.offline);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);

  useEffect(() => { void reload(); }, [reload]);
  return { data, offline, loading, error, reload };
}
