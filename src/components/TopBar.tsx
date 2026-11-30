import { useRef, useState } from 'react';
import type { GameState, Speed } from '../sim/types';
import { formatDate } from '../sim/calendar';
import { corruptionTier } from '../sim/corruption';
import { useGame } from '../store/gameStore';
import { downloadSave, readSaveFile, saveLocal } from '../sim/save';
import { Button, cx, fmt } from './ui';

const SPEEDS: { v: Speed; label: string }[] = [
  { v: 0.5, label: '0.5x' },
  { v: 1, label: '1x' },
  { v: 2, label: '2x' },
  { v: 4, label: '4x' },
];

export function TopBar({ game }: { game: GameState }) {
  const setSpeed = useGame((s) => s.setSpeed);
  const togglePause = useGame((s) => s.togglePause);
  const runDays = useGame((s) => s.runDays);
  const loadGame = useGame((s) => s.loadGame);
  const quit = useGame((s) => s.quit);
  const showToast = useGame((s) => s.showToast);
  const [menu, setMenu] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const region = game.regions.find((r) => r.id === game.player.regionId)!;
  const party = game.parties.find((p) => p.id === game.player.partyId)!;
  const tier = corruptionTier(party.corruption);
  const date = formatDate(game.date);

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#070D18]/95 backdrop-blur">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2 sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <span className="text-base">🏛️</span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[13px] font-black leading-tight">
              <span className="tabular-nums">{date}</span>
              <span className={cx('rounded px-1 text-[9px]', game.paused ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300')}>
                {game.paused ? '정지' : `${game.speed}x`}
              </span>
            </div>
            <div className="truncate text-[10px] text-slate-500">
              {region.defId && game.player.name} · {party.name} · {region.isPlayer ? '집권' : '야인'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={togglePause}
            aria-label={game.paused ? '재생' : '일시정지'}
            className={cx(
              'min-w-[34px] rounded-lg px-1.5 py-1 text-[11px] font-bold transition',
              game.paused ? 'bg-amber-500 text-white' : 'bg-white/5 text-slate-300 hover:bg-white/15',
            )}
          >
            {game.paused ? '▶' : '⏸'}
          </button>
          {SPEEDS.map((s) => (
            <button
              key={s.v}
              type="button"
              onClick={() => setSpeed(s.v)}
              className={cx(
                'min-w-[34px] rounded-lg px-1.5 py-1 text-[11px] font-bold transition',
                game.speed === s.v && !game.paused ? 'bg-sky-500 text-white' : 'bg-white/5 text-slate-300 hover:bg-white/15',
              )}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-2.5 text-right text-[11px] sm:gap-4">
          <div>
            <div className="text-[9px] text-slate-500">현금</div>
            <div className="font-bold tabular-nums text-emerald-300">{fmt(region.cash)}억</div>
          </div>
          <div>
            <div className="text-[9px] text-slate-500">정치자본</div>
            <div className="font-bold tabular-nums text-sky-300">{Math.round(game.player.politicalCapital)}</div>
          </div>
          <div>
            <div className="text-[9px] text-slate-500">지지율</div>
            <div className="font-bold tabular-nums text-slate-100">{game.player.approval.toFixed(1)}%</div>
          </div>
          <div className="hidden sm:block">
            <div className="text-[9px] text-slate-500">부패도</div>
            <div className={cx('font-bold tabular-nums', tier.color)}>
              {party.corruption.toFixed(0)} <span className="text-[9px]">{tier.name}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMenu(!menu)}
            className="rounded-lg bg-white/5 px-2 py-1.5 text-[11px] text-slate-300 hover:bg-white/15"
            aria-label="메뉴"
          >
            ⋯
          </button>
        </div>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto px-3 pb-1.5 text-[10px] text-slate-400 sm:px-4">
        <button
          type="button"
          onClick={() => {
            runDays(90);
            showToast('다음 결정까지 최대 90일 진행');
          }}
          className="whitespace-nowrap rounded-md bg-white/5 px-2 py-0.5 hover:bg-white/15"
        >
          ⏩ 다음 결정까지
        </button>
        <span className="whitespace-nowrap">인구 {fmt(region.pop, 1)}만</span>
        <span className="whitespace-nowrap">순현금 {fmt(region.monthlyIncome - region.monthlyCost)}억/월</span>
        <span className="whitespace-nowrap">부채 {fmt(region.debt)}억·{region.credit}</span>
        {game.player.trust < 0 && <span className="whitespace-nowrap text-red-400">시민 신뢰 {game.player.trust}</span>}
        {game.player.isPresident && <span className="whitespace-nowrap rounded bg-amber-500/20 px-1.5 text-amber-300">대통령</span>}
        {!region.isPlayer && <span className="whitespace-nowrap rounded bg-slate-500/20 px-1.5">야인</span>}
      </div>

      {menu && (
        <div className="absolute right-2 top-full z-40 mt-1 w-52 rounded-xl border border-white/15 bg-[#0D1728] p-1.5 shadow-2xl">
          <MenuItem
            onClick={() => {
              saveLocal(game);
              showToast('로컬에 저장했습니다');
              setMenu(false);
            }}
          >
            💾 로컬 저장 (슬롯 자동)
          </MenuItem>
          <MenuItem
            onClick={() => {
              downloadSave(game);
              setMenu(false);
            }}
          >
            ⬇️ JSON 내보내기
          </MenuItem>
          <MenuItem
            onClick={() => {
              fileRef.current?.click();
            }}
          >
            ⬆️ JSON 불러오기
          </MenuItem>
          <MenuItem
            onClick={() => {
              if (confirm('현재 게임을 종료하고 타이틀로? (자동 저장됩니다)')) quit();
              setMenu(false);
            }}
          >
            🚪 타이틀로
          </MenuItem>
        </div>
      )}
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          try {
            const g = await readSaveFile(f);
            loadGame(g);
            showToast('세이브를 불러왔습니다');
          } catch {
            showToast('세이브 파일을 읽을 수 없습니다');
          }
          setMenu(false);
        }}
      />
      <div className="hidden">
        <Button>hidden</Button>
      </div>
    </header>
  );
}

function MenuItem({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="block w-full rounded-lg px-3 py-2 text-left text-[12px] text-slate-200 hover:bg-white/10">
      {children}
    </button>
  );
}
