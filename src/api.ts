import { NetworkId, TriggerType, WatchtowerStateResponse } from './types';

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export function fetchState(network: NetworkId): Promise<WatchtowerStateResponse> {
  return requestJson(`/api/state?network=${network}`);
}

export function addWatchedAsset(body: {
  network: NetworkId;
  code: string;
  issuer: string;
  label?: string;
}) {
  return requestJson('/api/assets', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function removeWatchedAsset(id: string) {
  return requestJson(`/api/assets/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function armEjectorSeat(body: {
  network: NetworkId;
  owner: string;
  assetId: string;
  exitAsset: 'USDC' | 'XLM';
  amount: string;
  minExitAmount: string;
  triggerMask: number;
  minSeverity: number;
}) {
  return requestJson('/api/seats', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function disarmEjectorSeat(id: string) {
  return requestJson(`/api/seats/${id}/disarm`, { method: 'POST' });
}

export function manualEjectSeat(id: string) {
  return requestJson(`/api/seats/${id}/manual-eject`, { method: 'POST' });
}

export function simulateIncident(body: { assetId: string; triggerType: TriggerType }) {
  return requestJson('/api/simulate-incident', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function createSandbox() {
  return requestJson('/api/testnet/sandbox/create', { method: 'POST' });
}

export function mutateSandbox(action: 'enable_clawback' | 'rotate_signer' | 'mint_spike') {
  return requestJson('/api/testnet/sandbox/mutate', {
    method: 'POST',
    body: JSON.stringify({ action }),
  });
}
