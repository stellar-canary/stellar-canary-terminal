import type { NetworkId } from './types';

export const NETWORK_PASSPHRASES: Record<NetworkId, string> = {
  mainnet: 'Public Global Stellar Network ; September 2015',
  testnet: 'Test SDF Network ; September 2015',
};

export interface FreighterLikeApi {
  requestAccess?: () => Promise<{ address?: string; error?: string } | string>;
  getAddress?: () => Promise<{ address?: string; error?: string } | string>;
  getPublicKey?: () => Promise<string>;
  signTransaction?: (
    xdr: string,
    opts?: { networkPassphrase?: string; address?: string } | string
  ) => Promise<{ signedTxXdr?: string; signedXDR?: string; error?: string } | string>;
}

function getFreighterApi(win?: { freighterApi?: FreighterLikeApi }): FreighterLikeApi | null {
  const target =
    win ?? (typeof window !== 'undefined' ? (window as unknown as { freighterApi?: FreighterLikeApi }) : undefined);
  return target?.freighterApi ?? null;
}

export async function connectFreighterWallet(win?: { freighterApi?: FreighterLikeApi }): Promise<string | null> {
  const api = getFreighterApi(win);
  if (!api) return null;

  if (api.requestAccess) {
    const res = await api.requestAccess();
    if (typeof res === 'string' && res) return res;
    if (res && typeof res === 'object') {
      if (res.error) throw new Error(res.error);
      if (res.address) return res.address;
    }
  }

  if (api.getAddress) {
    const res = await api.getAddress();
    if (typeof res === 'string' && res) return res;
    if (res && typeof res === 'object') {
      if (res.error) throw new Error(res.error);
      if (res.address) return res.address;
    }
  }

  if (api.getPublicKey) {
    const key = await api.getPublicKey();
    if (key) return key;
  }

  return null;
}

export async function signTransactionWithFreighter(
  xdr: string,
  network: NetworkId,
  address?: string,
  win?: { freighterApi?: FreighterLikeApi }
): Promise<string> {
  const api = getFreighterApi(win);
  if (!api?.signTransaction) {
    throw new Error('Freighter wallet extension is not available in this browser.');
  }

  const networkPassphrase = NETWORK_PASSPHRASES[network];
  const res = await api.signTransaction(xdr, { networkPassphrase, address });

  if (typeof res === 'string' && res) {
    return res;
  }
  if (res && typeof res === 'object') {
    if (res.error) throw new Error(res.error);
    const signed = res.signedTxXdr || res.signedXDR;
    if (signed) return signed;
  }

  throw new Error('Freighter did not return a signed XDR.');
}
