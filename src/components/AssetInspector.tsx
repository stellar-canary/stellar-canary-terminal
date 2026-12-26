import { ExternalLink, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { fetchAssetHistory } from '../api';
import { AssetSnapshot, CanaryAlert, WatchedAsset } from '../types';

interface AssetInspectorProps {
  asset: WatchedAsset | null;
  snapshot: AssetSnapshot | undefined;
  onClose: () => void;
}

export function AssetInspector({ asset, snapshot, onClose }: AssetInspectorProps) {
  const [history, setHistory] = useState<AssetSnapshot[]>([]);
  const [assetAlerts, setAssetAlerts] = useState<CanaryAlert[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    if (!asset) {
      setHistory([]);
      setAssetAlerts([]);
      return;
    }
    let cancelled = false;
    setLoadingHistory(true);
    void fetchAssetHistory(asset.id)
      .then((res) => {
        if (!cancelled) {
          setHistory(res.history || []);
          setAssetAlerts(res.alerts || []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setHistory([]);
          setAssetAlerts([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingHistory(false);
      });
    return () => {
      cancelled = true;
    };
  }, [asset]);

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
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-white">
                {asset.code} — Issuer Telemetry
              </h3>
              <span
                className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded border ${
                  asset.governanceProfile === 'regulated'
                    ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                    : 'bg-slate-800 text-slate-300 border-slate-700'
                }`}
              >
                {asset.governanceProfile === 'regulated' ? 'Regulated' : 'Standard'}
              </span>
            </div>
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

            {/* Trust Score Timeline & Snapshot History */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold text-slate-200 uppercase tracking-wider text-[11px]">
                  Trust Score Timeline ({history.length} snapshots)
                </span>
                {loadingHistory && <span className="text-[11px] text-slate-400">Loading...</span>}
              </div>

              {history.length > 0 ? (
                <div className="space-y-3">
                  <div className="flex items-end gap-1 h-14 p-2 rounded-lg bg-slate-900 border border-slate-800">
                    {[...history].reverse().map((snap) => {
                      const hPct = Math.max(10, snap.risk.score);
                      const color =
                        snap.risk.score >= 82
                          ? 'bg-emerald-500'
                          : snap.risk.score >= 60
                          ? 'bg-amber-500'
                          : 'bg-rose-500';
                      return (
                        <div
                          key={snap.id}
                          title={`${new Date(snap.checkedAt).toLocaleTimeString()} · ${snap.risk.score}/100 (${snap.risk.grade})`}
                          className={`flex-1 rounded-t ${color} opacity-85 hover:opacity-100 transition-opacity`}
                          style={{ height: `${hPct}%` }}
                        />
                      );
                    })}
                  </div>

                  <div className="max-h-40 overflow-y-auto rounded-lg border border-slate-800">
                    <table className="w-full text-left border-collapse font-mono text-[11px]">
                      <thead className="bg-slate-900/90 text-slate-400 sticky top-0">
                        <tr>
                          <th className="py-1.5 px-2.5">Time</th>
                          <th className="py-1.5 px-2">Ledger</th>
                          <th className="py-1.5 px-2">Score</th>
                          <th className="py-1.5 px-2 text-right">Supply</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {history.slice(0, 10).map((h) => (
                          <tr key={h.id} className="text-slate-300">
                            <td className="py-1.5 px-2.5">
                              {new Date(h.checkedAt).toLocaleTimeString()}
                            </td>
                            <td className="py-1.5 px-2">#{h.ledgerSequence}</td>
                            <td className="py-1.5 px-2">
                              {h.risk.score}/100 ({h.risk.grade})
                            </td>
                            <td className="py-1.5 px-2 text-right">
                              {Number.parseFloat(h.supply || '0').toLocaleString(undefined, {
                                maximumFractionDigits: 0,
                              })}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                !loadingHistory && (
                  <div className="text-slate-500">No historical snapshots recorded yet.</div>
                )
              )}

              {assetAlerts.length > 0 && (
                <div className="mt-3 space-y-1.5">
                  <div className="font-semibold text-slate-200 uppercase tracking-wider text-[11px]">
                    Asset Alerts ({assetAlerts.length})
                  </div>
                  {assetAlerts.slice(0, 5).map((al) => (
                    <div
                      key={al.id}
                      className="px-2.5 py-1.5 rounded bg-rose-500/10 border border-rose-500/30 text-rose-200 flex items-center justify-between"
                    >
                      <span className="truncate pr-2">{al.title}</span>
                      <span className="font-mono text-[10px] shrink-0">SEV {al.severity}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Embeddable Ecosystem Trust API & SVG Badge */}
              <div className="mt-4 pt-3 border-t border-slate-800 space-y-1.5">
                <div className="font-semibold text-slate-200 uppercase tracking-wider text-[11px]">
                  Ecosystem Trust API &amp; Embeddable Badge
                </div>
                <div className="font-mono text-[11px] text-slate-300 bg-slate-900/90 border border-slate-800 rounded px-2.5 py-1.5 break-all">
                  GET /api/trust/{asset.network}/{asset.code}/{asset.issuer}
                </div>
                <div className="font-mono text-[11px] text-sky-300 bg-slate-900/90 border border-slate-800 rounded px-2.5 py-1.5 break-all">
                  ![{asset.code} Trust](/api/badge/{asset.network}/{asset.code}/{asset.issuer}.svg)
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
