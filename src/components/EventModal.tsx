import type { GameState } from '../sim/types';
import { COMPANY_BY_ID } from '../data/companies';
import { useGame } from '../store/gameStore';
import { Button, Modal, cx } from './ui';

export function EventModal({ game }: { game: GameState }) {
  const choose = useGame((s) => s.choose);
  const p = game.pending.find((x) => x.pauseGame) ?? game.pending[0];
  if (!p) return null;

  const isCompany = p.kind === 'company';
  const company = isCompany ? COMPANY_BY_ID[p.defId] : null;

  return (
    <Modal open title={p.title} dismissible={false}>
      <p className="text-[12px] leading-relaxed text-slate-300">{p.body}</p>

      {company && (
        <div className="mt-2 rounded-xl bg-white/5 p-2 text-[11px] text-slate-400">
          <div className="mb-1 font-semibold text-slate-200">{company.name}</div>
          <div className="grid grid-cols-2 gap-1">
            <span>투자 {company.investment.toLocaleString()}억</span>
            <span>세수 +{company.tax}억/월</span>
            <span>고용 -{company.jobs}%p</span>
            <span>부지 {company.slots}칸</span>
          </div>
          <div className="mt-1 text-[10px] text-red-300/80">이탈 조건: {company.exit}</div>
        </div>
      )}

      <div className="mt-3 space-y-1.5">
        {p.choices.map((c, i) => (
          <button
            key={c.label}
            type="button"
            onClick={() => choose(p.uid, i)}
            className={cx(
              'w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-left transition hover:border-sky-400 hover:bg-sky-500/10',
            )}
          >
            <div className="text-[12px] font-bold text-slate-100">{c.label}</div>
            <div className="text-[11px] text-slate-400">{c.desc}</div>
          </button>
        ))}
      </div>
      <div className="mt-2 text-center text-[10px] text-slate-600">선택하면 게임이 다시 흐릅니다</div>
    </Modal>
  );
}

export function Toast({ message, onClose }: { message: string; onClose: () => void }) {
  return (
    <div className="pointer-events-none fixed bottom-16 left-1/2 z-40 -translate-x-1/2 animate-pop">
      <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/15 bg-[#0D1728] px-4 py-2 text-[11px] text-slate-100 shadow-xl">
        {message}
        <button type="button" onClick={onClose} className="text-slate-500 hover:text-white">
          ✕
        </button>
      </div>
    </div>
  );
}

export function ResultBanner({ game }: { game: GameState }) {
  const e = game.currentElection;
  if (!e || e.phase !== 'done' || !e.result) return null;
  const r = e.result;
  return (
    <div className="rounded-2xl border border-white/15 bg-gradient-to-br from-[#101E33] to-[#0B1424] p-3">
      <div className="text-center text-[11px] text-slate-400">개표 결과</div>
      <div className={cx('text-center text-xl font-black', r.playerWon ? 'text-emerald-300' : 'text-red-300')}>
        {r.playerWon ? '당선' : '낙선'}
      </div>
      <div className="text-center text-[11px] text-slate-400">
        {r.winnerName} · {r.rows[0].share.toFixed(1)}% · 투표율 {r.turnout}%
      </div>
      {r.fraudulent && <div className="mt-1 text-center text-[11px] text-red-400">부정선거 의혹 — 시민 신뢰 붕괴</div>}
      <Button onClick={() => useGame.getState().setTab('election')} className="mt-2 w-full py-1.5 text-[11px]">
        자세히 보기
      </Button>
    </div>
  );
}
