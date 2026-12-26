import {
  AssetHistoryResponse,
  EscapeQuoteResponse,
  GovernanceProfile,
  NetworkId,
  TriggerType,
  WatchtowerStateResponse,
} from './types';

export const API_BASE = (
  (import.meta as unknown as { env?: { VITE_API_BASE_URL?: string } }).env?.VITE_API_BASE_URL || ''
).replace(/\/$/, '');

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, {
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

export function fetchAssetHistory(id: string): Promise<AssetHistoryResponse> {
  return requestJson(`/api/assets/${encodeURIComponent(id)}/history`);
}

export function addWatchedAsset(body: {
  network: NetworkId;
  code: string;
  issuer: string;
  label?: string;
  governanceProfile?: GovernanceProfile;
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

export function submitSignedXdr(body: {
  network: NetworkId;
  signedXdr: string;
  target: 'horizon' | 'soroban';
  seatId?: string;
}): Promise<{ hash: string; status: string }> {
  return requestJson('/api/tx/submit', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function fetchEscapeQuote(params: {
  network: NetworkId;
  assetId: string;
  exitAsset: 'USDC' | 'XLM';
  amount: string;
  slippageBps?: number;
}): Promise<EscapeQuoteResponse> {
  const qs = new URLSearchParams({
    network: params.network,
    assetId: params.assetId,
    exitAsset: params.exitAsset,
    amount: params.amount,
    slippageBps: String(params.slippageBps ?? 300),
  });
  return requestJson(`/api/quote?${qs.toString()}`);
}

export function clearSimulatedAlerts(): Promise<{ ok: boolean; removedCount: number }> {
  return requestJson('/api/alerts/simulated', { method: 'DELETE' });
}
