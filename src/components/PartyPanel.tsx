import { useState } from 'react';
import type { GameState } from '../sim/types';
import { POLICY_DEFS } from '../data/policies';
import { corruptionTier } from '../sim/corruption';
import { ACHIEVEMENTS } from '../sim/engine';
import { REGION_DEFS } from '../data/regions';
import { useGame } from '../store/gameStore';
import { Bar, Button, Chip, Panel, cx, fmt } from './ui';

export function PartyPanel({ game }: { game: GameState }) {
  const outset = useGame((s) => s.outlaw);
  const reform = useGame((s) => s.reformParty);
  const president = useGame((s) => s.president);
  const showToast = useGame((s) => s.showToast);
  const [target, setTarget] = useState(game.player.regionId);
  const party = game.parties.find((p) => p.id === game.player.partyId)!;
  const tier = corruptionTier(party.corruption);
  const region = game.regions.find((r) => r.id === game.player.regionId)!;
  const presidentCards = POLICY_DEFS.filter((p) => p.presidentialOnly);
  const fundraiseCd = game.policyCooldowns['fundraise'] ?? 0;

  const fundraise = (kind: 'small' | 'corp') => {
    if (fundraiseCd > game.absoluteDay) {
      showToast(`다음 모금까지 ${fundraiseCd - game.absoluteDay}일`);
      return;
    }
    party.funds += kind === 'small' ? 20 : 80;
    if (kind === 'corp') party.corruption = Math.min(100, party.corruption + 5);
    game.policyCooldowns['fundraise'] = game.absoluteDay + 30;
    showToast(kind === 'small' ? '소액 후원 +20억' : '기업 후원 +80억 (부패 +5)');
    useGame.setState({ tick: useGame.getState().tick + 1 });
  };

  return (
    <div className="space-y-3">
      <Panel title="당무" right={<Chip color={party.color}>{party.name}</Chip>}>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-xl bg-black/25 p-2">
            <div className="text-[9px] text-slate-500">전국 지지율</div>
            <div className="text-base font-black text-slate-100">{party.support.toFixed(1)}%</div>
          </div>
          <div className="rounded-xl bg-black/25 p-2">
            <div className="text-[9px] text-slate-500">부패도</div>
            <div className={cx('text-base font-black', tier.color)}>
              {party.corruption.toFixed(0)} <span className="text-[10px]">{tier.name}</span>
            </div>
          </div>
          <div className="rounded-xl bg-black/25 p-2">
            <div className="text-[9px] text-slate-500">당 자금</div>
            <div className="text-base font-black text-slate-100">{fmt(party.funds)}억</div>
          </div>
          <div className="rounded-xl bg-black/25 p-2">
            <div className="text-[9px] text-slate-500">당내 지지도</div>
            <div className="text-base font-black text-slate-100">{party.factionSupport.toFixed(0)}</div>
          </div>
        </div>
        <div className="mt-2 space-y-1">
          <Bar value={party.corruption} max={100} color={party.corruption >= 80 ? '#EF4444' : party.corruption >= 60 ? '#F97316' : '#38BDF8'} label="부패도 (80 이상 부정선거 개방)" showValue={tier.note} />
          <Bar value={party.factionSupport} max={100} color="#A78BFA" label="당내 지지도 (55 미만이면 경선 위험)" />
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <Button onClick={() => fundraise('small')} className="text-[10px]">
            소액 후원 +20억
          </Button>
          <Button onClick={() => fundraise('corp')} className="text-[10px]">
            기업 후원 +80억 (부패 +5)
          </Button>
          <Button onClick={reform} className="text-[10px]">
            당 쇄신 (당내 +8, 부패 -2 · 30억)
          </Button>
          {!region.isPlayer && (
            <Button onClick={() => outset('reform')} className="text-[10px]">
              야인 당 쇄신 (무료 · 당내 +8)
            </Button>
          )}
          {fundraiseCd > game.absoluteDay && <span className="text-[10px] text-slate-500">모금 쿨다운 {fundraiseCd - game.absoluteDay}일</span>}
        </div>
      </Panel>

      <Panel title="전국 정당 현황">
        <div className="space-y-1.5">
          {[...game.parties].sort((a, b) => b.support - a.support).map((p) => (
            <div key={p.id} className="flex items-center gap-2">
              <span className="w-16 shrink-0 text-[11px] font-semibold" style={{ color: p.color }}>
                {p.name}
              </span>
              <div className="flex-1">
                <Bar value={p.support} max={100} height={5} color={p.color} />
              </div>
              <span className="w-10 shrink-0 text-right text-[10px] tabular-nums text-slate-300">{p.support.toFixed(1)}%</span>
              <span className={cx('w-12 shrink-0 text-right text-[10px] tabular-nums', p.corruption >= 80 ? 'text-red-400' : 'text-slate-500')}>
                부패 {p.corruption.toFixed(0)}
              </span>
              {p.isRuling && <span className="shrink-0 rounded bg-sky-500/20 px-1 text-[9px] text-sky-300">여당</span>}
              {p.isPlayer && <span className="shrink-0 rounded bg-amber-500/20 px-1 text-[9px] text-amber-300">내 당</span>}
            </div>
          ))}
        </div>
      </Panel>

      {game.player.isPresident ? (
        <Panel title="대통령 권한" right={<Chip color="#FBBF24">전국 단위</Chip>}>
          <div className="mb-2 flex items-center gap-1.5 text-[10px] text-slate-400">
            <span>대상 권역</span>
            <select
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="rounded-lg border border-white/15 bg-black/40 px-2 py-1 text-[11px] text-slate-200"
            >
              {REGION_DEFS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.short}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {presidentCards.map((c) => {
              const cd = Math.max(0, (game.policyCooldowns[c.id] ?? 0) - game.absoluteDay);
              const locked = cd > 0;
              return (
                <button
                  key={c.id}
                  type="button"
                  disabled={locked}
                  onClick={() => {
                    const res = president(c.id, target);
                    void res;
                  }}
                  className={cx(
                    'rounded-xl border border-white/10 bg-white/5 p-2 text-left transition',
                    locked ? 'cursor-not-allowed opacity-45' : 'hover:border-amber-400/60',
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-bold text-slate-100">{c.name}</span>
                    <span className="text-[10px] text-amber-300">PC {c.pc}</span>
                  </div>
                  <div className="text-[10px] text-slate-400">{c.desc}</div>
                  <div className="text-[9px] text-red-300/70">{c.side}</div>
                  <div className={cx('mt-0.5 text-[9px]', locked ? 'font-semibold text-amber-300' : 'text-slate-500')}>
                    {locked ? `쿨다운 ${cd}일 남음` : `사용 가능 · 쿨다운 ${c.cooldown}일`}
                  </div>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[10px] text-slate-500">
            대통령 행보는 집권당 부패도를 올리고 야당을 낮추는 식으로 각 당에 비대칭적으로 작용합니다.
          </p>
        </Panel>
      ) : (
        <Panel title="대통령 권한">
          <p className="text-[11px] text-slate-500">대선에서 승리하면 전국 정책 카드·교부금 배분·국제정세 개입 권한이 열립니다.</p>
        </Panel>
      )}

      <Panel title="업적">
        <div className="flex flex-wrap gap-1">
          {game.achievements.length === 0 && <span className="text-[11px] text-slate-500">아직 달성한 업적이 없습니다.</span>}
          {game.achievements.map((a) => (
            <Chip key={a} color="#FBBF24">
              🏅 {ACHIEVEMENTS[a] ?? a}
            </Chip>
          ))}
        </div>
      </Panel>
    </div>
  );
}
