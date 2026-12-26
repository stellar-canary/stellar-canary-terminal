import { Activity, Radio, ShieldAlert, Wallet } from 'lucide-react';
import { NetworkId } from '../types';

interface HeaderBarProps {
  network: NetworkId;
  onNetworkChange: (n: NetworkId) => void;
  latestLedger: number;
  countdownSec: number;
  sseConnected: boolean;
  streamActive?: boolean;
  walletAddress: string;
  onWalletChange: (addr: string) => void;
  onConnectFreighter: () => void;
}

export function HeaderBar({
  network,
  onNetworkChange,
  latestLedger,
  countdownSec,
  sseConnected,
  streamActive,
  walletAddress,
  onWalletChange,
  onConnectFreighter,
}: HeaderBarProps) {
  return (
    <header className="border-b border-slate-800/90 bg-[#0d1322]/90 backdrop-blur sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold tracking-tight text-white">
                STELLAR CANARY
              </h1>
              <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                Non-Custodial Ejector Seat
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Real-time protocol flag, signer &amp; stellar.toml immune system
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Live 5s Watchdog Heartbeat */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800 text-xs">
            <Radio
              className={`w-3.5 h-3.5 ${
                sseConnected ? 'text-emerald-400 animate-pulse' : 'text-amber-400'
              }`}
            />
            <span className="text-slate-300 font-mono">
              {streamActive ? 'STREAMING' : sseConnected ? 'LIVE' : 'POLL'} · {countdownSec}s
            </span>
            <span className="text-slate-600">|</span>
            <Activity className="w-3.5 h-3.5 text-sky-400" />
            <span className="font-mono text-sky-300">
              Ledger #{latestLedger > 0 ? latestLedger.toLocaleString() : '—'}
            </span>
          </div>

          {/* Network Switcher */}
          <div className="inline-flex rounded-lg bg-slate-900 p-0.5 border border-slate-800">
            <button
              onClick={() => onNetworkChange('mainnet')}
              className={`px-3 py-1 rounded-md text-xs font-medium transition ${
                network === 'mainnet'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Mainnet
            </button>
            <button
              onClick={() => onNetworkChange('testnet')}
              className={`px-3 py-1 rounded-md text-xs font-medium transition ${
                network === 'testnet'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Testnet
            </button>
          </div>

          {/* Wallet */}
          <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1">
            <Wallet className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              value={walletAddress}
              onChange={(e) => onWalletChange(e.target.value)}
              placeholder="G... Stellar address"
              className="bg-transparent text-xs font-mono text-slate-200 placeholder:text-slate-600 focus:outline-none w-36 sm:w-44"
            />
            <button
              onClick={onConnectFreighter}
              className="text-[11px] px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
              title="Connect Freighter Wallet"
            >
              Freighter
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
