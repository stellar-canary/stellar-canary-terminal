import { Eye, Plus, Search, ShieldCheck, Trash2, Zap } from 'lucide-react';
import { useState } from 'react';
import { AssetSnapshot, GovernanceProfile, NetworkId, WatchedAsset } from '../types';
import { AssetSortMode, filterAndSortAssets } from '../utils';

interface AssetTableProps {
  network: NetworkId;
  assets: WatchedAsset[];
  snapshots: Record<string, AssetSnapshot>;
  onInspect: (asset: WatchedAsset) => void;
  onSelectForSeat: (asset: WatchedAsset) => void;
  onAddAsset: (
    code: string,
    issuer: string,
    governanceProfile: GovernanceProfile
  ) => Promise<void>;
  onRemoveAsset: (id: string) => Promise<void>;
}

function gradeBadge(score: number, grade: string) {
  if (score >= 82) {
    return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40';
  }
  if (score >= 60) {
    return 'bg-amber-500/15 text-amber-300 border-amber-500/40';
  }
  return 'bg-rose-500/15 text-rose-300 border-rose-500/40';
}

export function AssetTable({
  network,
  assets,
  snapshots,
  onInspect,
  onSelectForSeat,
  onAddAsset,
  onRemoveAsset,
}: AssetTableProps) {
  const [code, setCode] = useState('');
  const [issuer, setIssuer] = useState('');
  const [governanceProfile, setGovernanceProfile] =
    useState<GovernanceProfile>('permissionless');
  const [adding, setAdding] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<AssetSortMode>('default');

  const visibleAssets = filterAndSortAssets(assets, snapshots, searchQuery, sortMode);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setAdding(true);
    try {
      await onAddAsset(code.trim(), issuer.trim(), governanceProfile);
      setCode('');
      setIssuer('');
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Failed to add asset');
    } finally {
      setAdding(false);
    }
  }

  return (
    <section className="rounded-xl border border-slate-800/90 bg-[#111827]/90 overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            Live Asset Trust Registry ({network.toUpperCase()})
          </h2>
          <p className="text-xs text-slate-400">
            Polled every 5s directly from Stellar Horizon &amp; issuer{' '}
            <code className="text-slate-300">stellar.toml</code>
          </p>
        </div>

        <form onSubmit={handleAdd} className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Code (e.g. XLM)"
            className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 w-28 focus:outline-none focus:border-emerald-500"
            required
          />
          <input
            type="text"
            value={issuer}
            onChange={(e) => setIssuer(e.target.value)}
            placeholder="Issuer G... public key"
            className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white placeholder:text-slate-500 w-52 focus:outline-none focus:border-emerald-500"
            required
          />
          <select
            value={governanceProfile}
            onChange={(e) => setGovernanceProfile(e.target.value as GovernanceProfile)}
            className="px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
            title="Issuer governance profile"
          >
            <option value="permissionless">Standard</option>
            <option value="regulated">Regulated</option>
          </select>
          <button
            type="submit"
            disabled={adding}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-xs font-medium text-white transition"
          >
            <Plus className="w-3.5 h-3.5" />
            {adding ? 'Adding...' : 'Track Asset'}
          </button>
        </form>
      </div>

      {err && (
        <div className="px-4 py-2 bg-rose-500/10 border-b border-rose-500/30 text-xs text-rose-300">
          {err}
        </div>
      )}

      <div className="px-4 py-2 border-b border-slate-800/70 bg-slate-900/30 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by code, domain, or issuer..."
            className="w-full pl-8 pr-2.5 py-1 rounded-md bg-slate-900 border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-slate-600"
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-slate-400">Sort:</span>
          <select
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as AssetSortMode)}
            className="px-2 py-1 rounded-md bg-slate-900 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-slate-600"
          >
            <option value="default">Default</option>
            <option value="risk_asc">Riskiest First</option>
            <option value="risk_desc">Safest First</option>
            <option value="supply_desc">Highest Supply</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-800/80 text-[11px] uppercase tracking-wider text-slate-400 bg-slate-900/40">
              <th className="py-2.5 px-4">Asset</th>
              <th className="py-2.5 px-3">Trust Score</th>
              <th className="py-2.5 px-3">Protocol Flags</th>
              <th className="py-2.5 px-3">Signers</th>
              <th className="py-2.5 px-3">stellar.toml</th>
              <th className="py-2.5 px-3 text-right">Supply</th>
              <th className="py-2.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 text-xs">
            {visibleAssets.map((asset) => {
              const snap = snapshots[asset.id];
              const score = snap?.risk.score ?? 0;
              const grade = snap?.risk.grade ?? '—';

              return (
                <tr
                  key={asset.id}
                  className="hover:bg-slate-800/35 transition-colors"
                >
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-sm">
                        {asset.code}
                      </span>
                      {asset.isSandbox && (
                        <span className="px-1.5 py-0.5 text-[10px] rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                          SANDBOX
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono">
                      {asset.issuer.slice(0, 6)}...{asset.issuer.slice(-6)}
                      {snap?.homeDomain ? ` · ${snap.homeDomain}` : ''}
                    </div>
                  </td>

                  <td className="py-3 px-3">
                    {snap ? (
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border font-mono font-semibold ${gradeBadge(
                          score,
                          grade
                        )}`}
                      >
                        {score}/100 ({grade})
                      </span>
                    ) : (
                      <span className="text-slate-500 font-mono">Polling...</span>
                    )}
                  </td>

                  <td className="py-3 px-3">
                    {snap ? (
                      <div className="flex flex-wrap gap-1">
                        {snap.flags.authClawbackEnabled && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 font-mono text-[10px]">
                            CLAWBACK
                          </span>
                        )}
                        {snap.flags.authRevocable && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono text-[10px]">
                            REVOCABLE
                          </span>
                        )}
                        {snap.flags.authImmutable ? (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono text-[10px]">
                            IMMUTABLE
                          </span>
                        ) : (
                          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700 font-mono text-[10px]">
                            MUTABLE
                          </span>
                        )}
                      </div>
                    ) : (
                      '—'
                    )}
                  </td>

                  <td className="py-3 px-3 font-mono text-slate-300">
                    {snap ? (
                      <span>
                        {snap.signers.filter((s) => s.weight > 0).length} key(s) ·{' '}
                        <span className="text-slate-400">
                          {snap.thresholds.low}/{snap.thresholds.med}/{snap.thresholds.high}
                        </span>
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>

                  <td className="py-3 px-3 font-mono">
                    {snap?.toml.reachable ? (
                      <span className="text-emerald-400 text-[11px]">
                        OK · {snap.toml.sha256?.slice(0, 8)}
                      </span>
                    ) : (
                      <span className="text-slate-500 text-[11px]">Unverified</span>
                    )}
                  </td>

                  <td className="py-3 px-3 text-right font-mono text-slate-200">
                    {snap
                      ? Number.parseFloat(snap.supply || '0').toLocaleString(undefined, {
                          maximumFractionDigits: 0,
                        })
                      : '—'}
                  </td>

                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => onInspect(asset)}
                        className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                        title="Inspect Issuer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onSelectForSeat(asset)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 transition font-medium"
                        title="Arm Ejector Seat"
                      >
                        <Zap className="w-3 h-3" />
                        Arm Seat
                      </button>
                      <button
                        onClick={() => void onRemoveAsset(asset.id)}
                        className="p-1.5 rounded-md bg-slate-900 hover:bg-rose-500/20 text-slate-500 hover:text-rose-300 transition"
                        title="Stop Watching"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
