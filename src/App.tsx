import { useCallback, useEffect, useState } from 'react';
import {
  API_BASE,
  addWatchedAsset,
  armEjectorSeat,
  clearSimulatedAlerts,
  createSandbox,
  disarmEjectorSeat,
  fetchState,
  manualEjectSeat,
  mutateSandbox,
  removeWatchedAsset,
  simulateIncident,
  submitSignedXdr,
} from './api';
import { connectFreighterWallet, signTransactionWithFreighter } from './wallet';
import { AlertAndDrillPanel } from './components/AlertAndDrillPanel';
import { AssetInspector } from './components/AssetInspector';
import { AssetTable } from './components/AssetTable';
import { EjectorSeatPanel } from './components/EjectorSeatPanel';
import { HeaderBar } from './components/HeaderBar';
import {
  AssetSnapshot,
  CanaryAlert,
  EjectorSeat,
  NetworkId,
  TriggerType,
  WatchtowerStateResponse,
  WatchedAsset,
} from './types';

export default function App() {
  const [network, setNetwork] = useState<NetworkId>('testnet');
  const [data, setData] = useState<WatchtowerStateResponse | null>(null);
  const [sseConnected, setSseConnected] = useState(false);
  const [countdownSec, setCountdownSec] = useState(5);
  const [walletAddress, setWalletAddress] = useState('');
  const [inspectedAsset, setInspectedAsset] = useState<WatchedAsset | null>(null);
  const [selectedSeatAssetId, setSelectedSeatAssetId] = useState('');

  const refreshState = useCallback(async (net: NetworkId) => {
    try {
      const next = await fetchState(net);
      setData(next);
      if (net === 'testnet' && next.sandbox?.holderPublic) {
        setWalletAddress((prev) => prev || next.sandbox!.holderPublic);
      }
    } catch (err) {
      console.error('Failed to fetch state:', err);
    }
  }, []);

  useEffect(() => {
    void refreshState(network);
    setSelectedSeatAssetId('');
  }, [network, refreshState]);

  // 5-second countdown ticker
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdownSec((prev) => (prev <= 1 ? 5 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Live SSE stream from Watchtower (apply matching-network events directly)
  useEffect(() => {
    const es = new EventSource(`${API_BASE}/api/stream`);
    es.addEventListener('connected', () => setSseConnected(true));

    es.addEventListener('tick', (ev) => {
      try {
        const payload = JSON.parse((ev as MessageEvent).data) as {
          network: NetworkId;
          ledgerSequence: number;
          checkedAt: string;
          snapshots: AssetSnapshot[];
        };
        if (payload.network !== network) return;
        setCountdownSec(5);
        setData((prev) => {
          if (!prev || prev.network !== network) return prev;
          const nextSnaps = { ...prev.snapshots };
          for (const s of payload.snapshots) {
            nextSnaps[s.assetId] = s;
          }
          return {
            ...prev,
            latestLedger: payload.ledgerSequence || prev.latestLedger,
            lastTickAt: payload.checkedAt || prev.lastTickAt,
            snapshots: nextSnaps,
          };
        });
      } catch {
        void refreshState(network);
      }
    });

    es.addEventListener('alert', (ev) => {
      try {
        const alert = JSON.parse((ev as MessageEvent).data) as CanaryAlert;
        if (alert.network !== network) return;
        setData((prev) => {
          if (!prev || prev.network !== network) return prev;
          if (prev.alerts.some((a) => a.id === alert.id)) return prev;
          return { ...prev, alerts: [alert, ...prev.alerts].slice(0, 100) };
        });
      } catch {
        void refreshState(network);
      }
    });

    const handleSeatEvent = (ev: Event) => {
      try {
        const seat = JSON.parse((ev as MessageEvent).data) as EjectorSeat;
        if (seat.network !== network) return;
        setData((prev) => {
          if (!prev || prev.network !== network) return prev;
          const exists = prev.seats.some((s) => s.id === seat.id);
          const seats = exists
            ? prev.seats.map((s) => (s.id === seat.id ? seat : s))
            : [seat, ...prev.seats];
          return { ...prev, seats };
        });
      } catch {
        void refreshState(network);
      }
    };

    es.addEventListener('seat_triggered', handleSeatEvent);
    es.addEventListener('seat_armed', handleSeatEvent);

    es.addEventListener('alerts_cleared', () => {
      setData((prev) => {
        if (!prev) return prev;
        return { ...prev, alerts: prev.alerts.filter((al) => !al.simulated) };
      });
    });

    es.addEventListener('snapshot', (ev) => {
      try {
        const snap = JSON.parse((ev as MessageEvent).data) as AssetSnapshot;
        if (snap.network !== network) return;
        setData((prev) => {
          if (!prev || prev.network !== network) return prev;
          return {
            ...prev,
            snapshots: { ...prev.snapshots, [snap.assetId]: snap },
          };
        });
      } catch {
        void refreshState(network);
      }
    });

    es.onerror = () => setSseConnected(false);

    return () => {
      es.close();
      setSseConnected(false);
    };
  }, [network, refreshState]);

  async function handleConnectFreighter() {
    try {
      const key = await connectFreighterWallet();
      if (key) {
        setWalletAddress(key);
        return;
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Freighter connection failed');
      return;
    }
    if (data?.sandbox?.holderPublic) {
      setWalletAddress(data.sandbox.holderPublic);
    } else {
      alert(
        'Freighter browser extension not detected. Paste any Stellar G... address or launch the Testnet Sandbox to auto-populate a funded holder key.'
      );
    }
  }

  async function handleSignAndSubmitSeatXdr(
    seatId: string,
    xdr: string,
    target: 'horizon' | 'soroban'
  ) {
    const signedXdr = await signTransactionWithFreighter(xdr, network, walletAddress || undefined);
    const res = await submitSignedXdr({ network, signedXdr, target, seatId });
    await refreshState(network);
    return res;
  }

  const assets = data?.assets ?? [];
  const snapshots = data?.snapshots ?? {};
  const alerts = data?.alerts ?? [];
  const seats = data?.seats ?? [];

  const avgScore =
    assets.length > 0
      ? Math.round(
          assets.reduce((acc, a) => acc + (snapshots[a.id]?.risk.score ?? 0), 0) / assets.length
        )
      : 0;
  const armedCount = seats.filter((s) => s.status === 'armed').length;

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100">
      <HeaderBar
        network={network}
        onNetworkChange={setNetwork}
        latestLedger={data?.latestLedger ?? 0}
        countdownSec={countdownSec}
        sseConnected={sseConnected}
        streamActive={data?.streamActive}
        walletAddress={walletAddress}
        onWalletChange={setWalletAddress}
        onConnectFreighter={() => void handleConnectFreighter()}
      />

      <main className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        {/* Stats Ribbon */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-4 rounded-xl border border-slate-800 bg-[#111827]/90">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">
              Watched Issuers
            </div>
            <div className="text-2xl font-bold font-mono text-white mt-1">{assets.length}</div>
          </div>
          <div className="p-4 rounded-xl border border-slate-800 bg-[#111827]/90">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">
              Avg Trust Score
            </div>
            <div className="text-2xl font-bold font-mono text-emerald-400 mt-1">
              {avgScore}/100
            </div>
          </div>
          <div className="p-4 rounded-xl border border-slate-800 bg-[#111827]/90">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">
              Red-Flag Alerts
            </div>
            <div className="text-2xl font-bold font-mono text-rose-400 mt-1">{alerts.length}</div>
          </div>
          <div className="p-4 rounded-xl border border-slate-800 bg-[#111827]/90">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">
              Armed Ejector Seats
            </div>
            <div className="text-2xl font-bold font-mono text-amber-400 mt-1">{armedCount}</div>
          </div>
        </div>

        {/* Live Asset Table */}
        <AssetTable
          network={network}
          assets={assets}
          snapshots={snapshots}
          onInspect={(asset) => setInspectedAsset(asset)}
          onSelectForSeat={(asset) => setSelectedSeatAssetId(asset.id)}
          onAddAsset={async (code, issuer, governanceProfile) => {
            await addWatchedAsset({ network, code, issuer, governanceProfile });
            await refreshState(network);
          }}
          onRemoveAsset={async (id) => {
            await removeWatchedAsset(id);
            await refreshState(network);
          }}
        />

        {/* Lower Split: Ejector Seat Console + Alert Feed / Drill Lab */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <EjectorSeatPanel
            network={network}
            assets={assets}
            seats={seats}
            soroban={data?.soroban}
            walletAddress={walletAddress}
            selectedAssetId={selectedSeatAssetId}
            onSelectAssetId={setSelectedSeatAssetId}
            onArmSeat={async (payload) => {
              await armEjectorSeat(payload);
              await refreshState(network);
            }}
            onDisarmSeat={async (id) => {
              await disarmEjectorSeat(id);
              await refreshState(network);
            }}
            onManualEject={async (id) => {
              await manualEjectSeat(id);
              await refreshState(network);
            }}
            onSignAndSubmit={handleSignAndSubmitSeatXdr}
          />

          <AlertAndDrillPanel
            network={network}
            assets={assets}
            alerts={alerts}
            sandbox={data?.sandbox ?? null}
            onSimulate={async (assetId: string, triggerType: TriggerType) => {
              await simulateIncident({ assetId, triggerType });
              await refreshState(network);
            }}
            onCreateSandbox={async () => {
              const res = (await createSandbox()) as { holderPublic?: string; asset?: WatchedAsset };
              if (res.holderPublic) setWalletAddress(res.holderPublic);
              if (res.asset?.id) setSelectedSeatAssetId(res.asset.id);
              await refreshState('testnet');
            }}
            onMutateSandbox={async (action) => {
              await mutateSandbox(action);
              await refreshState('testnet');
            }}
            onClearDrills={async () => {
              await clearSimulatedAlerts();
              await refreshState(network);
            }}
          />
        </div>
      </main>

      <AssetInspector
        asset={inspectedAsset}
        snapshot={inspectedAsset ? snapshots[inspectedAsset.id] : undefined}
        onClose={() => setInspectedAsset(null)}
      />
    </div>
  );
}
