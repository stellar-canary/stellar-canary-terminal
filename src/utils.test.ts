import assert from 'node:assert/strict';
import test from 'node:test';
import type { AssetSnapshot, CanaryAlert, WatchedAsset } from './types.ts';
import { filterAlerts, filterAndSortAssets } from './utils.ts';

function makeAsset(code: string, issuer: string, label: string): WatchedAsset {
  return {
    id: `mainnet:${code}:${issuer}`,
    network: 'mainnet',
    code,
    issuer,
    label,
    addedAt: '2026-12-21T00:00:00.000Z',
  };
}

function makeSnap(asset: WatchedAsset, score: number, supply: string, homeDomain = ''): AssetSnapshot {
  return {
    id: `snap_${asset.code}`,
    assetId: asset.id,
    network: asset.network,
    code: asset.code,
    issuer: asset.issuer,
    checkedAt: '2026-12-21T00:00:00.000Z',
    ledgerSequence: 100,
    flags: {
      authRequired: false,
      authRevocable: false,
      authImmutable: true,
      authClawbackEnabled: false,
    },
    signers: [],
    thresholds: { low: 1, med: 1, high: 1 },
    homeDomain,
    toml: { domain: homeDomain, url: null, reachable: false, sha256: null, assetListed: false },
    supply,
    numAccounts: 10,
    xlmBidDepth: '100',
    risk: { score, grade: score >= 82 ? 'A' : 'D', factors: [] },
  };
}

test('filterAndSortAssets filters by code/domain and sorts without mutating input', () => {
  const usdc = makeAsset('USDC', 'GUSDC', 'Circle USD');
  const aqua = makeAsset('AQUA', 'GAQUA', 'Aquarius');
  const shx = makeAsset('SHX', 'GSHX', 'Stronghold');
  const input = [usdc, aqua, shx];

  const snapshots = {
    [usdc.id]: makeSnap(usdc, 95, '500000', 'centre.io'),
    [aqua.id]: makeSnap(aqua, 45, '9000000', 'aqua.network'),
    [shx.id]: makeSnap(shx, 70, '100000', 'stronghold.co'),
  };

  assert.deepEqual(
    filterAndSortAssets(input, snapshots, 'aqua.net', 'default').map((a) => a.code),
    ['AQUA']
  );
  assert.deepEqual(
    filterAndSortAssets(input, snapshots, '', 'risk_asc').map((a) => a.code),
    ['AQUA', 'SHX', 'USDC']
  );
  assert.deepEqual(
    filterAndSortAssets(input, snapshots, '', 'risk_desc').map((a) => a.code),
    ['USDC', 'SHX', 'AQUA']
  );
  assert.deepEqual(
    filterAndSortAssets(input, snapshots, '', 'supply_desc').map((a) => a.code),
    ['AQUA', 'USDC', 'SHX']
  );
  assert.deepEqual(
    input.map((a) => a.code),
    ['USDC', 'AQUA', 'SHX']
  );
});

test('filterAlerts separates on-chain and simulated drill alerts', () => {
  const alerts: CanaryAlert[] = [
    {
      id: '1',
      assetId: 'a',
      network: 'testnet',
      code: 'CNRY',
      issuer: 'G1',
      triggerType: 'FLAG_TOGGLE',
      triggerMask: 2,
      severity: 95,
      title: 'Live',
      details: '',
      evidenceHash: 'abc',
      ledgerSequence: 1,
      createdAt: '2026-12-21T00:00:00.000Z',
      simulated: false,
    },
    {
      id: '2',
      assetId: 'a',
      network: 'testnet',
      code: 'CNRY',
      issuer: 'G1',
      triggerType: 'SIGNER_CHANGE',
      triggerMask: 1,
      severity: 90,
      title: 'Drill',
      details: '',
      evidenceHash: 'def',
      ledgerSequence: 2,
      createdAt: '2026-12-21T00:00:00.000Z',
      simulated: true,
    },
  ];

  assert.equal(filterAlerts(alerts, 'all').length, 2);
  assert.deepEqual(
    filterAlerts(alerts, 'onchain').map((a) => a.id),
    ['1']
  );
  assert.deepEqual(
    filterAlerts(alerts, 'drill').map((a) => a.id),
    ['2']
  );
});
