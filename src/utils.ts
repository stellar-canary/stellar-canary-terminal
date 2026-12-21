import type { AssetSnapshot, CanaryAlert, WatchedAsset } from './types.ts';

export type AssetSortMode = 'default' | 'risk_asc' | 'risk_desc' | 'supply_desc';
export type AlertFilterMode = 'all' | 'onchain' | 'drill';

export function filterAndSortAssets(
  assets: WatchedAsset[],
  snapshots: Record<string, AssetSnapshot>,
  query: string,
  sortMode: AssetSortMode
): WatchedAsset[] {
  const q = query.trim().toLowerCase();
  const filtered = q
    ? assets.filter((asset) => {
        const domain = snapshots[asset.id]?.homeDomain || '';
        return (
          asset.code.toLowerCase().includes(q) ||
          asset.issuer.toLowerCase().includes(q) ||
          asset.label.toLowerCase().includes(q) ||
          domain.toLowerCase().includes(q)
        );
      })
    : [...assets];

  if (sortMode === 'default') {
    return filtered;
  }

  return [...filtered].sort((a, b) => {
    const snapA = snapshots[a.id];
    const snapB = snapshots[b.id];
    if (sortMode === 'risk_asc') {
      return (snapA?.risk.score ?? 101) - (snapB?.risk.score ?? 101);
    }
    if (sortMode === 'risk_desc') {
      return (snapB?.risk.score ?? -1) - (snapA?.risk.score ?? -1);
    }
    const supA = Number.parseFloat(snapA?.supply || '0') || 0;
    const supB = Number.parseFloat(snapB?.supply || '0') || 0;
    return supB - supA;
  });
}

export function filterAlerts(alerts: CanaryAlert[], mode: AlertFilterMode): CanaryAlert[] {
  if (mode === 'onchain') {
    return alerts.filter((al) => !al.simulated);
  }
  if (mode === 'drill') {
    return alerts.filter((al) => al.simulated);
  }
  return alerts;
}
