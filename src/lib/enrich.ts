import type { EnrichedNotiz } from '@/types/enriched';
import type { Kategorien, Notiz } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => String(r.fields[f] ?? '')).join(' ').trim();
}

interface NotizMaps {
  kategorienMap: Map<string, Kategorien>;
}

export function enrichNotiz(
  notiz: Notiz[],
  maps: NotizMaps
): EnrichedNotiz[] {
  return notiz.map(r => ({
    ...r,
    kategorie_refName: resolveDisplay(r.fields.kategorie_ref, maps.kategorienMap, 'kategorie_name'),
  }));
}
