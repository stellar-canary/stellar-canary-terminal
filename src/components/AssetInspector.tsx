import { ExternalLink, X } from 'lucide-react';
import { AssetSnapshot, WatchedAsset } from '../types';

interface AssetInspectorProps {
  asset: WatchedAsset | null;
  snapshot: AssetSnapshot | undefined;
  onClose: () => void;
}

export function AssetInspector({ asset, snapshot, onClose }: AssetInspectorProps) {
  if (!asset) return null;

  const explorerBase =
    asset.network === 'mainnet'
      ? 'https://stellar.expert/explorer/public/account'
      : 'https://stellar.expert/explorer/testnet/account';

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#111827] border border-slate-700 rounded-xl max-w-2xl w-full max-h-[88vh] overflow-y-auto shadow-2xl">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between sticky top-0 bg-[#111827]">
          <div>
            <h3 className="text-base font-bold text-white">
              {asset.code} — Issuer Telemetry
            </h3>
            <p className="text-xs font-mono text-slate-400 break-all">{asset.issuer}</p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={`${explorerBase}/${asset.issuer}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-sky-300"
            >
              Explorer <ExternalLink className="w-3 h-3" />
            </a>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {!snapshot ? (
          <div className="p-6 text-sm text-slate-400">Waiting for first Horizon snapshot...</div>
        ) : (
          <div className="p-5 space-y-5 text-xs">
            {/* Risk Breakdown */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold text-slate-200 uppercase tracking-wider text-[11px]">
                  Trust Score Breakdown
                </span>
                <span className="font-mono font-bold text-sm text-white">
                  {snapshot.risk.score}/100 ({snapshot.risk.grade})
                </span>
              </div>
              <div className="space-y-1.5">
                {snapshot.risk.factors.map((f) => (
                  <div
                    key={f.code}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg border ${
                      f.severity === 'danger'
                        ? 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                        : f.severity === 'warn'
                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                        : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-200'
                    }`}
                  >
                    <span>{f.label}</span>
                    <span className="font-mono font-semibold">
                      {f.impact === 0 ? 'PASS' : f.impact}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Signers */}
            <div>
              <div className="font-semibold text-slate-200 uppercase tracking-wider text-[11px] mb-2">
                Signers &amp; Thresholds (Low {snapshot.thresholds.low} / Med{' '}
                {snapshot.thresholds.med} / High {snapshot.thresholds.high})
              </div>
              <div className="space-y-1.5">
                {snapshot.signers.map((s) => (
                  <div
                    key={s.key}
                    className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 font-mono"
                  >
                    <span className="text-slate-300 truncate max-w-[75%]">{s.key}</span>
                    <span className="text-sky-300">weight: {s.weight}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* TOML & Liquidity */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1">
                <div className="text-slate-400 uppercase text-[10px]">stellar.toml</div>
                <div className="font-mono text-slate-200">
                  {snapshot.homeDomain || 'None'}
                </div>
                <div className="font-mono text-[11px] text-slate-400 break-all">
                  SHA-256: {snapshot.toml.sha256 || 'N/A'}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1">
                <div className="text-slate-400 uppercase text-[10px]">
                  Ledger &amp; SDEX Bid Depth
                </div>
                <div className="font-mono text-slate-200">
                  Ledger #{snapshot.ledgerSequence.toLocaleString()}
                </div>
                <div className="font-mono text-[11px] text-slate-400">
                  XLM Bid Depth: {snapshot.xlmBidDepth} XLM · Accounts: {snapshot.numAccounts}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
