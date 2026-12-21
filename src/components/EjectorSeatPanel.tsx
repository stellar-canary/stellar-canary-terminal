import { Check, Copy, ExternalLink, ShieldOff, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { fetchEscapeQuote } from '../api';
import {
  EjectorSeat,
  EscapeQuoteResponse,
  NetworkId,
  TRIGGER_CRITICAL_SCORE,
  TRIGGER_FLAG_TOGGLE,
  TRIGGER_SIGNER_CHANGE,
  TRIGGER_SUPPLY_SPIKE,
  TRIGGER_TOML_TAMPER,
  WatchtowerStateResponse,
  WatchedAsset,
} from '../types';

interface EjectorSeatPanelProps {
  network: NetworkId;
  assets: WatchedAsset[];
  seats: EjectorSeat[];
  soroban?: WatchtowerStateResponse['soroban'];
  walletAddress: string;
  selectedAssetId: string;
  onSelectAssetId: (id: string) => void;
  onArmSeat: (payload: {
    network: NetworkId;
    owner: string;
    assetId: string;
    exitAsset: 'USDC' | 'XLM';
    amount: string;
    minExitAmount: string;
    triggerMask: number;
    minSeverity: number;
  }) => Promise<void>;
  onDisarmSeat: (id: string) => Promise<void>;
  onManualEject: (id: string) => Promise<void>;
  onSignAndSubmit?: (
    seatId: string,
    xdr: string,
    target: 'horizon' | 'soroban'
  ) => Promise<{ hash: string; status: string }>;
}

const TRIGGERS = [
  { flag: TRIGGER_FLAG_TOGGLE, label: 'Flag Toggle (Clawback/Freeze)' },
  { flag: TRIGGER_SIGNER_CHANGE, label: 'Signer / Multisig Change' },
  { flag: TRIGGER_TOML_TAMPER, label: 'stellar.toml Tamper' },
  { flag: TRIGGER_SUPPLY_SPIKE, label: 'Sudden Supply Mint' },
  { flag: TRIGGER_CRITICAL_SCORE, label: 'Critical Score (<40)' },
];

export function EjectorSeatPanel({
  network,
  assets,
  seats,
  soroban,
  walletAddress,
  selectedAssetId,
  onSelectAssetId,
  onArmSeat,
  onDisarmSeat,
  onManualEject,
  onSignAndSubmit,
}: EjectorSeatPanelProps) {
  const [exitAsset, setExitAsset] = useState<'USDC' | 'XLM'>('XLM');
  const [amount, setAmount] = useState('100');
  const [minExitAmount, setMinExitAmount] = useState('90');
  const [triggerMask, setTriggerMask] = useState(
    TRIGGER_FLAG_TOGGLE | TRIGGER_SIGNER_CHANGE | TRIGGER_TOML_TAMPER
  );
  const [minSeverity, setMinSeverity] = useState(75);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [signingId, setSigningId] = useState<string | null>(null);
  const [signResult, setSignResult] = useState<Record<string, string>>({});
  const [slippageBps, setSlippageBps] = useState(300);
  const [quote, setQuote] = useState<EscapeQuoteResponse | null>(null);
  const [quoting, setQuoting] = useState(false);

  useEffect(() => {
    if (!selectedAssetId && assets.length > 0) {
      onSelectAssetId(assets[0].id);
    }
  }, [assets, selectedAssetId, onSelectAssetId]);

  useEffect(() => {
    const num = Number.parseFloat(amount);
    if (!selectedAssetId || !Number.isFinite(num) || num <= 0) {
      setQuote(null);
      return;
    }
    let cancelled = false;
    setQuoting(true);
    const timer = setTimeout(() => {
      void fetchEscapeQuote({
        network,
        assetId: selectedAssetId,
        exitAsset,
        amount: amount.trim(),
        slippageBps,
      })
        .then((res) => {
          if (!cancelled) setQuote(res);
        })
        .catch(() => {
          if (!cancelled) setQuote(null);
        })
        .finally(() => {
          if (!cancelled) setQuoting(false);
        });
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [network, selectedAssetId, exitAsset, amount, slippageBps]);

  function toggleFlag(flag: number) {
    setTriggerMask((prev) => (prev & flag ? prev & ~flag : prev | flag));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!walletAddress.trim()) {
      setError('Enter a Stellar G... wallet address in the top bar (or create a Testnet Sandbox).');
      return;
    }
    setSubmitting(true);
    try {
      await onArmSeat({
        network,
        owner: walletAddress.trim(),
        assetId: selectedAssetId,
        exitAsset,
        amount,
        minExitAmount,
        triggerMask,
        minSeverity,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to arm seat');
    } finally {
      setSubmitting(false);
    }
  }

  function copyXdr(id: string, xdr: string) {
    void navigator.clipboard.writeText(xdr);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  }

  async function handleSignXdr(seatId: string, xdr: string, target: 'horizon' | 'soroban') {
    if (!onSignAndSubmit) return;
    setError(null);
    setSigningId(seatId);
    try {
      const res = await onSignAndSubmit(seatId, xdr, target);
      setSignResult((prev) => ({ ...prev, [seatId]: res.hash }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Freighter signing failed');
    } finally {
      setSigningId(null);
    }
  }

  return (
    <section className="rounded-xl border border-slate-800/90 bg-[#111827]/90 overflow-hidden flex flex-col">
      <div className="px-4 py-3 border-b border-slate-800 flex items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-400" />
            Non-Custodial Ejector Seat Console
          </h2>
          <p className="text-xs text-slate-400">
            Tokens never leave your wallet. Arm an automated exit policy &amp; inspect the real Stellar XDR.
          </p>
        </div>
        {soroban?.configured && soroban.contractId && (
          <a
            href={`https://stellar.expert/explorer/${
              network === 'mainnet' ? 'public' : 'testnet'
            }/contract/${soroban.contractId}`}
            target="_blank"
            rel="noreferrer"
            className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono text-[10px] hover:bg-emerald-500/25"
            title="View deployed Soroban EjectorSeat contract"
          >
            Soroban: {soroban.contractId.slice(0, 6)}...{soroban.contractId.slice(-4)}
            <ExternalLink className="w-2.5 h-2.5" />
          </a>
        )}
      </div>

      <form onSubmit={handleSubmit} className="p-4 space-y-3 border-b border-slate-800/80 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-slate-400 mb-1">Watched Asset</label>
            <select
              value={selectedAssetId}
              onChange={(e) => onSelectAssetId(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-amber-500"
            >
              {assets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.code} ({a.issuer.slice(0, 6)}...{a.issuer.slice(-4)})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Exit Asset</label>
            <select
              value={exitAsset}
              onChange={(e) => setExitAsset(e.target.value as 'USDC' | 'XLM')}
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-amber-500"
            >
              <option value="XLM">XLM (Native)</option>
              <option value="USDC">USDC</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-slate-400 mb-1">Max Exit Amount</label>
            <input
              type="text"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 font-mono text-white focus:outline-none focus:border-amber-500"
              required
            />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Min Output ({exitAsset})</label>
            <input
              type="text"
              value={minExitAmount}
              onChange={(e) => setMinExitAmount(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 font-mono text-white focus:outline-none focus:border-amber-500"
              required
            />
          </div>
        </div>

        {/* Live SDEX Quote & Slippage Presets */}
        <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-slate-400">
              {quoting
                ? 'Fetching SDEX path quote...'
                : quote?.hasLiquidity
                ? `Est: ${Number.parseFloat(quote.estimatedExitAmount).toFixed(4)} ${exitAsset} (${quote.path.join(' → ')})`
                : 'No direct SDEX liquidity path found'}
            </span>
            <div className="flex items-center gap-1">
              {[100, 300, 500, 1000].map((bps) => (
                <button
                  type="button"
                  key={bps}
                  onClick={() => setSlippageBps(bps)}
                  className={`px-1.5 py-0.5 rounded font-mono text-[10px] border transition ${
                    slippageBps === bps
                      ? 'bg-amber-500/20 border-amber-500/50 text-amber-200'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {bps / 100}%
                </button>
              ))}
            </div>
          </div>
          {quote?.hasLiquidity && (
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-mono text-slate-400">
                Suggested Min ({slippageBps / 100}% slip):{' '}
                <strong className="text-emerald-300">{quote.suggestedMinExitAmount}</strong>{' '}
                {exitAsset}
              </span>
              <button
                type="button"
                onClick={() => setMinExitAmount(quote.suggestedMinExitAmount)}
                className="px-2 py-0.5 rounded bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-500/30 text-[10px] font-medium"
              >
                Apply Suggested Min
              </button>
            </div>
          )}
        </div>

        <div>
          <label className="block text-slate-400 mb-1.5">
            Trigger Conditions (Bitmask: {triggerMask})
          </label>
          <div className="flex flex-wrap gap-1.5">
            {TRIGGERS.map((t) => {
              const active = (triggerMask & t.flag) !== 0;
              return (
                <button
                  type="button"
                  key={t.flag}
                  onClick={() => toggleFlag(t.flag)}
                  className={`px-2 py-1 rounded-md border text-[11px] transition ${
                    active
                      ? 'bg-amber-500/20 border-amber-500/50 text-amber-200'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="flex justify-between text-slate-400 mb-1">
            <span>Min Alert Severity</span>
            <span className="font-mono text-amber-300">{minSeverity}/100</span>
          </div>
          <input
            type="range"
            min={30}
            max={100}
            value={minSeverity}
            onChange={(e) => setMinSeverity(Number(e.target.value))}
            className="w-full accent-amber-500"
          />
        </div>

        {error && (
          <div className="p-2 rounded bg-rose-500/15 border border-rose-500/30 text-rose-300">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || !selectedAssetId}
          className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold transition flex items-center justify-center gap-1.5"
        >
          <Zap className="w-3.5 h-3.5" />
          {submitting ? 'Arming Seat & Building XDR...' : 'Arm Non-Custodial Ejector Seat'}
        </button>
      </form>

      {/* Armed / Triggered Seats */}
      <div className="p-4 space-y-2.5 max-h-96 overflow-y-auto text-xs">
        {seats.length === 0 ? (
          <p className="text-slate-500 text-center py-4">
            No Ejector Seats armed on {network}.
          </p>
        ) : (
          seats.map((seat) => (
            <div
              key={seat.id}
              className={`p-3 rounded-lg border space-y-2 ${
                seat.status === 'triggered'
                  ? 'bg-rose-500/10 border-rose-500/40'
                  : seat.status === 'armed'
                  ? 'bg-slate-900/90 border-amber-500/30'
                  : 'bg-slate-900/40 border-slate-800 opacity-60'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="font-semibold text-white">
                  {seat.amount} {seat.watchedCode} → ≥{seat.minExitAmount} {seat.exitAsset}
                </div>
                <span
                  className={`px-2 py-0.5 rounded font-mono text-[10px] uppercase ${
                    seat.status === 'triggered'
                      ? 'bg-rose-500/25 text-rose-200'
                      : seat.status === 'armed'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {seat.status}
                </span>
              </div>

              <div className="font-mono text-[11px] text-slate-400">
                Owner: {seat.owner.slice(0, 8)}...{seat.owner.slice(-6)} · Mask {seat.triggerMask} ·
                Sev ≥{seat.minSeverity}
              </div>

              {seat.executionNote && (
                <div className="text-[11px] text-amber-200 bg-black/25 px-2.5 py-1.5 rounded">
                  {seat.executionNote}
                </div>
              )}

              {(seat.executionTxHash || seat.onChainSeatTxHash || signResult[seat.id]) && (
                <a
                  href={`https://stellar.expert/explorer/${
                    seat.network === 'mainnet' ? 'public' : 'testnet'
                  }/tx/${seat.executionTxHash || seat.onChainSeatTxHash || signResult[seat.id]}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-mono text-sky-300 hover:underline"
                >
                  Verified On-Chain Tx:{' '}
                  {(seat.executionTxHash || seat.onChainSeatTxHash || signResult[seat.id]).slice(
                    0,
                    14
                  )}
                  ...
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => copyXdr(seat.id, seat.unsignedXdr)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-mono"
                  >
                    {copiedId === seat.id ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" /> Copied XDR
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" /> Copy Escape XDR
                      </>
                    )}
                  </button>
                  {onSignAndSubmit && seat.status === 'armed' && (
                    <button
                      type="button"
                      disabled={signingId === seat.id}
                      onClick={() => void handleSignXdr(seat.id, seat.unsignedXdr, 'horizon')}
                      className="px-2 py-1 rounded bg-sky-500/20 hover:bg-sky-500/30 disabled:opacity-50 text-sky-200 border border-sky-500/30 text-[11px]"
                    >
                      {signingId === seat.id ? 'Signing...' : 'Sign & Submit Escape'}
                    </button>
                  )}
                  {onSignAndSubmit && seat.sacApproveXdr && seat.status === 'armed' && (
                    <button
                      type="button"
                      disabled={signingId === seat.id}
                      onClick={() => void handleSignXdr(seat.id, seat.sacApproveXdr!, 'soroban')}
                      className="px-2 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/30 disabled:opacity-50 text-emerald-200 border border-emerald-500/30 text-[11px]"
                    >
                      Sign SAC Approve
                    </button>
                  )}
                  {onSignAndSubmit && seat.sorobanArmXdr && seat.status === 'armed' && (
                    <button
                      type="button"
                      disabled={signingId === seat.id}
                      onClick={() => void handleSignXdr(seat.id, seat.sorobanArmXdr!, 'soroban')}
                      className="px-2 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 disabled:opacity-50 text-amber-200 border border-amber-500/30 text-[11px]"
                    >
                      Sign Soroban Arm
                    </button>
                  )}
                </div>

                {seat.status === 'armed' && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void onManualEject(seat.id)}
                      className="px-2 py-1 rounded bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 text-[11px]"
                    >
                      Manual Eject
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDisarmSeat(seat.id)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px]"
                    >
                      <ShieldOff className="w-3 h-3" /> Disarm
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
