import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import type { DashboardSummary } from '@/types/dashboard';

export function useDashboard(days?: number) {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    api
      .get<DashboardSummary>('/dashboard', {
        params: days && days > 0 ? { days } : {},
      })
      .then((response) => {
        if (active) setData(response.data);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Gagal memuat dashboard');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [days, reloadKey]);

  const retry = useCallback(() => setReloadKey((key) => key + 1), []);

  return { data, loading, error, retry };
}
