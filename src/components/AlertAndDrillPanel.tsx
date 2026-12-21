import { AlertTriangle, ExternalLink, Flame, FlaskConical, Siren, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  CanaryAlert,
  NetworkId,
  TestnetSandboxState,
  TriggerType,
  WatchedAsset,
} from '../types';
import { AlertFilterMode, filterAlerts } from '../utils';

interface AlertAndDrillPanelProps {
  network: NetworkId;
  assets: WatchedAsset[];
  alerts: CanaryAlert[];
  sandbox: TestnetSandboxState | null;
  onSimulate: (assetId: string, triggerType: TriggerType) => Promise<void>;
  onCreateSandbox: () => Promise<void>;
  onMutateSandbox: (action: 'enable_clawback' | 'rotate_signer' | 'mint_spike') => Promise<void>;
  onClearDrills?: () => Promise<void>;
}

export function AlertAndDrillPanel({
  network,
  assets,
  alerts,
  sandbox,
  onSimulate,
  onCreateSandbox,
  onMutateSandbox,
  onClearDrills,
}: AlertAndDrillPanelProps) {
  const [tab, setTab] = useState<'drill' | 'testnet'>(
    network === 'testnet' ? 'testnet' : 'drill'
  );
  const [drillAssetId, setDrillAssetId] = useState(assets[0]?.id || '');
  const [triggerType, setTriggerType] = useState<TriggerType>('FLAG_TOGGLE');
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [alertFilter, setAlertFilter] = useState<AlertFilterMode>('all');

  const visibleAlerts = filterAlerts(alerts, alertFilter);
  const hasDrills = alerts.some((al) => al.simulated);

  useEffect(() => {
    setTab(network === 'testnet' ? 'testnet' : 'drill');
  }, [network]);

  useEffect(() => {
    if (!assets.some((a) => a.id === drillAssetId)) {
      setDrillAssetId(assets[0]?.id || '');
    }
  }, [assets, drillAssetId]);

  async function handleDrill() {
    const targetId = drillAssetId || assets[0]?.id;
    if (!targetId) return;
    setBusy(true);
    setStatusMsg(null);
    try {
      await onSimulate(targetId, triggerType);
      setStatusMsg('Drill alert injected & matching Ejector Seats evaluated.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Drill failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateSandbox() {
    setBusy(true);
    setStatusMsg(null);
    try {
      await onCreateSandbox();
      setStatusMsg(
        'Testnet Sandbox live! Issuer + Holder funded via Friendbot, 1000 CNRY minted, and SDEX exit liquidity seeded.'
      );
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Sandbox creation failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleMutate(action: 'enable_clawback' | 'rotate_signer' | 'mint_spike') {
    setBusy(true);
    setStatusMsg(null);
    try {
      await onMutateSandbox(action);
      setStatusMsg(`Real Testnet transaction (${action}) broadcast & scanned by Watchtower!`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Mutation failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-xl border border-slate-800/90 bg-[#111827]/90 overflow-hidden flex flex-col">
      {/* Canary Drill & Live-Fire Lab */}
      <div className="p-4 border-b border-slate-800 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-sky-400" />
            Canary Drill &amp; Testnet Live-Fire Lab
          </h2>
          <div className="inline-flex rounded-lg bg-slate-900 p-0.5 border border-slate-800 text-[11px]">
            <button
              onClick={() => setTab('drill')}
              className={`px-2.5 py-1 rounded-md transition ${
                tab === 'drill' ? 'bg-sky-500/20 text-sky-300' : 'text-slate-400'
              }`}
            >
              Instant Drill
            </button>
            <button
              onClick={() => setTab('testnet')}
              className={`px-2.5 py-1 rounded-md transition ${
                tab === 'testnet' ? 'bg-amber-500/20 text-amber-300' : 'text-slate-400'
              }`}
            >
              Real Testnet Live-Fire
            </button>
          </div>
        </div>

        {tab === 'drill' ? (
          <div className="space-y-2.5 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                value={drillAssetId || assets[0]?.id || ''}
                onChange={(e) => setDrillAssetId(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
              >
                {assets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.code} ({a.network})
                  </option>
                ))}
              </select>
              <select
                value={triggerType}
                onChange={(e) => setTriggerType(e.target.value as TriggerType)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
              >
                <option value="FLAG_TOGGLE">Enable Clawback / Freeze</option>
                <option value="SIGNER_CHANGE">Multisig Hijack / Signer Added</option>
                <option value="TOML_TAMPER">stellar.toml Tampered</option>
                <option value="SUPPLY_SPIKE">Sudden Supply Mint (+240%)</option>
              </select>
            </div>
            <button
              onClick={() => void handleDrill()}
              disabled={busy || assets.length === 0}
              className="w-full py-2 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-semibold flex items-center justify-center gap-1.5 transition"
            >
              <Siren className="w-3.5 h-3.5" />
              {busy ? 'Firing...' : 'Fire Simulated Red-Flag Incident'}
            </button>
          </div>
        ) : (
          <div className="space-y-2.5 text-xs">
            {network !== 'testnet' ? (
              <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-200">
                Switch the top-bar network to <strong>Testnet</strong> to run real Friendbot &amp;
                on-chain Horizon mutations.
              </div>
            ) : (
              <>
                <button
                  onClick={() => void handleCreateSandbox()}
                  disabled={busy}
                  className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold flex items-center justify-center gap-1.5 transition"
                >
                  <Flame className="w-3.5 h-3.5" />
                  {busy
                    ? 'Funding via Friendbot & Seeding SDEX...'
                    : sandbox?.active
                    ? 'Reset Real Testnet Sandbox (CNRY)'
                    : 'Launch Real Testnet Sandbox (Friendbot)'}
                </button>

                {sandbox?.active && (
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 space-y-2">
                    <div className="font-mono text-[11px] text-slate-300">
                      Holder: {sandbox.holderPublic.slice(0, 10)}...{sandbox.holderPublic.slice(-6)}
                      <br />
                      Issuer: {sandbox.issuerPublic.slice(0, 10)}...{sandbox.issuerPublic.slice(-6)}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        onClick={() => void handleMutate('enable_clawback')}
                        disabled={busy}
                        className="px-2 py-1.5 rounded bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-500/30 text-[11px] font-medium"
                      >
                        1. Enable Clawback
                      </button>
                      <button
                        onClick={() => void handleMutate('rotate_signer')}
                        disabled={busy}
                        className="px-2 py-1.5 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/30 text-[11px] font-medium"
                      >
                        2. Rotate Signer
                      </button>
                      <button
                        onClick={() => void handleMutate('mint_spike')}
                        disabled={busy}
                        className="px-2 py-1.5 rounded bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-500/30 text-[11px] font-medium"
                      >
                        3. Mint +5k CNRY
                      </button>
                    </div>
                    {sandbox.lastTxHash && (
                      <a
                        href={`https://stellar.expert/explorer/testnet/tx/${sandbox.lastTxHash}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-mono text-sky-300 hover:underline"
                      >
                        Last Sandbox Tx: {sandbox.lastTxHash.slice(0, 14)}...
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {statusMsg && (
          <div className="text-[11px] px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-slate-200">
            {statusMsg}
          </div>
        )}
      </div>

      {/* Live Red-Flag Alert Stream */}
      <div className="px-4 py-2.5 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-white flex items-center gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
          Red-Flag Alert Feed
          <span className="text-[11px] font-mono text-slate-400 font-normal">
            ({visibleAlerts.length})
          </span>
        </span>
        <div className="flex items-center gap-1.5">
          <div className="inline-flex rounded-md bg-slate-900 p-0.5 border border-slate-800 text-[10px]">
            {(['all', 'onchain', 'drill'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setAlertFilter(mode)}
                className={`px-2 py-0.5 rounded capitalize transition ${
                  alertFilter === mode
                    ? 'bg-rose-500/20 text-rose-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {mode === 'onchain' ? 'On-Chain' : mode}
              </button>
            ))}
          </div>
          {onClearDrills && hasDrills && (
            <button
              type="button"
              onClick={() => void onClearDrills()}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px]"
              title="Clear simulated drill alerts"
            >
              <Trash2 className="w-3 h-3" /> Clear Drills
            </button>
          )}
        </div>
      </div>

      <div className="p-4 space-y-2 max-h-80 overflow-y-auto text-xs">
        {visibleAlerts.length === 0 ? (
          <p className="text-slate-500 text-center py-6">
            {alerts.length === 0
              ? 'All watched issuers are clean. No red flags detected.'
              : 'No alerts match the selected filter.'}
          </p>
        ) : (
          visibleAlerts.map((al) => (
            <div
              key={al.id}
              className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-rose-200">{al.title}</span>
                <span className="px-1.5 py-0.5 rounded bg-rose-500/25 text-rose-200 font-mono text-[10px]">
                  SEV {al.severity}
                </span>
              </div>
              <p className="text-slate-300 text-[11px]">{al.details}</p>
              {al.onChainTxHash && (
                <a
                  href={`https://stellar.expert/explorer/${
                    al.network === 'mainnet' ? 'public' : 'testnet'
                  }/tx/${al.onChainTxHash}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[10px] font-mono text-sky-300 hover:underline"
                >
                  On-Chain Alert Tx: {al.onChainTxHash.slice(0, 14)}...
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              )}
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 pt-0.5">
                <span>SHA-256: {al.evidenceHash.slice(0, 16)}...</span>
                <span>
                  {al.simulated ? 'DRILL · ' : 'ON-CHAIN · '}
                  {new Date(al.createdAt).toLocaleTimeString()}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
