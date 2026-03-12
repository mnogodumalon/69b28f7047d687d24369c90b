import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Notiz, Kategorien } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [notiz, setNotiz] = useState<Notiz[]>([]);
  const [kategorien, setKategorien] = useState<Kategorien[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [notizData, kategorienData] = await Promise.all([
        LivingAppsService.getNotiz(),
        LivingAppsService.getKategorien(),
      ]);
      setNotiz(notizData);
      setKategorien(kategorienData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to load data'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const kategorienMap = useMemo(() => {
    const m = new Map<string, Kategorien>();
    kategorien.forEach(r => m.set(r.record_id, r));
    return m;
  }, [kategorien]);

  return { notiz, setNotiz, kategorien, setKategorien, loading, error, fetchAll, kategorienMap };
}