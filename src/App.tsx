import { useEffect } from 'react';
import { useGame, maybeAutosave } from './store/gameStore';
import { StartScreen } from './components/StartScreen';
import { TopBar } from './components/TopBar';
import { KoreaMap, PartyLegend } from './components/KoreaMap';
import { MapPanel } from './components/MapPanel';
import { Dashboard } from './components/Dashboard';
import { BuildModal } from './components/BuildModal';
import { PolicyDeck } from './components/PolicyDeck';
import { ElectionRoom } from './components/ElectionRoom';
import { PartyPanel } from './components/PartyPanel';
import { EventModal, ResultBanner, Toast } from './components/EventModal';
import { NewsTicker } from './components/NewsTicker';
import { Panel, cx } from './components/ui';

const TABS: { id: 'map' | 'city' | 'policy' | 'election' | 'party'; label: string; icon: string }[] = [
  { id: 'city', label: '내 도시', icon: '🏙️' },
  { id: 'map', label: '전국', icon: '🗺️' },
  { id: 'policy', label: '정책', icon: '🃏' },
  { id: 'election', label: '선거', icon: '🗳️' },
  { id: 'party', label: '당무', icon: '🎖️' },
];

export default function App() {
  const game = useGame((s) => s.game);
  const tick = useGame((s) => s.tick);
  void tick;

  // 실시간 루프 — 1x = 1초에 1일
  useEffect(() => {
    if (!game) return;
    if (game.paused || game.speed === 0) return;
    const ms = Math.max(120, 1000 / game.speed);
    const id = window.setInterval(() => {
      const store = useGame.getState();
      const g = store.game;
      if (!g) return;
      store.step();
      if (g.absoluteDay % 30 === 0) maybeAutosave(g);
    }, ms);
    return () => window.clearInterval(id);
    // game.speed / paused 변화에만 재설정
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game?.paused, game?.speed, !!game]);

  // 토스트 자동 닫힘
  const toast = useGame((s) => s.toast);
  const dismissToast = useGame((s) => s.dismissToast);
  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => dismissToast(), 2200);
    return () => window.clearTimeout(id);
  }, [toast, dismissToast]);

  if (!game) return <StartScreen />;

  return <GameShell />;
}

function GameShell() {
  const game = useGame((s) => s.game)!;
  const tab = useGame((s) => s.tab);
  const setTab = useGame((s) => s.setTab);
  const selected = useGame((s) => s.selectedRegion);
  const selectRegion = useGame((s) => s.selectRegion);
  const toast = useGame((s) => s.toast);
  const dismissToast = useGame((s) => s.dismissToast);
  const region = game.regions.find((r) => r.id === game.player.regionId)!;

  return (
    <div className="flex min-h-dvh flex-col bg-[#070D18] text-slate-100">
      <TopBar game={game} />

      <nav className="sticky top-[60px] z-20 border-b border-white/10 bg-[#070D18]/95 px-2 backdrop-blur sm:top-[64px] sm:px-4">
        <div className="mx-auto flex max-w-7xl gap-1 py-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cx(
                'flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition sm:flex-none sm:px-3',
                tab === t.id ? 'bg-sky-500/20 text-sky-300' : 'text-slate-400 hover:bg-white/5',
              )}
            >
              <span>{t.icon}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </nav>

      <main className="mx-auto w-full max-w-7xl flex-1 px-2 py-2 pb-24 sm:px-4 sm:pb-16">
        {tab === 'city' && (
          <div className="space-y-3">
            <ResultBanner game={game} />
            <Dashboard game={game} />
          </div>
        )}

        {tab === 'map' && (
          <div className="grid gap-3 lg:grid-cols-[1.55fr_1fr]">
            <Panel title="대한민국 14개 권역" pad={false} className="overflow-hidden">
              <div className="h-[52vh] min-h-[320px] w-full sm:h-[62vh]">
                <KoreaMap game={game} selectedId={selected ?? game.player.regionId} onSelect={(id) => selectRegion(id)} />
              </div>
              <div className="border-t border-white/10 px-3 py-2">
                <PartyLegend game={game} />
              </div>
            </Panel>
            <div className="space-y-2">
              <MapPanel game={game} selected={selected} />
              <Panel title="세계지수">
                <div className="grid grid-cols-2 gap-1.5 text-[10px] sm:grid-cols-4">
                  {Object.entries(game.world.indices).map(([k, v]) => (
                    <div key={k} className="rounded-lg bg-black/25 px-1.5 py-1">
                      <div className="text-[9px] text-slate-500">{WORLD_LABEL[k] ?? k}</div>
                      <div className={cx('font-bold tabular-nums', v > 110 ? 'text-emerald-300' : v < 90 ? 'text-red-300' : 'text-slate-200')}>
                        {v.toFixed(k === 'rate' ? 1 : 0)}
                      </div>
                    </div>
                  ))}
                </div>
                {game.world.active.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {game.world.active.map((a) => (
                      <span key={a.id} className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] text-slate-300">
                        {a.id} · D-{a.endDay - game.absoluteDay}
                      </span>
                    ))}
                  </div>
                )}
              </Panel>
            </div>
          </div>
        )}

        {tab === 'policy' && <PolicyDeck game={game} />}
        {tab === 'election' && <ElectionRoom game={game} />}
        {tab === 'party' && <PartyPanel game={game} />}
      </main>

      <div className="fixed inset-x-0 bottom-0 z-30">
        <NewsTicker game={game} />
      </div>

      <BuildModal game={game} />
      <EventModal game={game} />
      {toast && <Toast message={toast} onClose={dismissToast} />}

      {!region.isPlayer && (
        <div className="pointer-events-none fixed left-1/2 top-24 z-10 -translate-x-1/2">
          <span className="rounded-full bg-red-500/20 px-3 py-1 text-[10px] text-red-300">야인 상태 · 시정 권한은 AI에게</span>
        </div>
      )}
    </div>
  );
}

const WORLD_LABEL: Record<string, string> = {
  economy: '세계경기',
  fx: '환율',
  oil: '유가',
  rate: '금리',
  tariff: '관세',
  shipping: '해운',
  tourist: '관광수요',
  geopolitics: '지정학',
};
