import type { GameState, PolicyDef } from '../sim/types';
import { POLICY_BY_ID } from '../data/policies';
import { useGame } from '../store/gameStore';
import { Bar, Button, Chip, Panel, cx } from './ui';

const CAT_COLOR: Record<string, string> = {
  tax: '#F59E0B',
  welfare: '#F472B6',
  industry: '#38BDF8',
  regulation: '#A78BFA',
  transport: '#22D3EE',
  politics: '#34D399',
  president: '#FBBF24',
};

const CAT_NAME: Record<string, string> = {
  tax: '조세·재정',
  welfare: '복지·주거',
  industry: '산업·노동',
  regulation: '규제·치안·환경',
  transport: '교통·교육',
  politics: '여론·정치',
  president: '대통령',
};

export function PolicyDeck({ game }: { game: GameState }) {
  const playCard = useGame((s) => s.playCard);
  const reshuffle = useGame((s) => s.reshuffle);
  const pc = game.player.politicalCapital;
  const party = game.parties.find((p) => p.id === game.player.partyId)!;

  return (
    <div className="space-y-3">
      <Panel title="정치자본" right={<span className="text-[11px] text-slate-400">카드를 굴리는 연료 · 상한 100</span>}>
        <Bar value={pc} max={100} color="#38BDF8" label={`${Math.round(pc)} / 100`} showValue={`부패 ${party.corruption.toFixed(0)}`} />
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-400">
          <Chip>매주 1장 · 매월 2장 드로우</Chip>
          <Chip>손패 최대 5장</Chip>
          <Chip>덱 {game.deck.length}장</Chip>
          <Button variant="ghost" onClick={reshuffle} className="ml-auto px-2 py-1 text-[10px]">
            덱 재구성 (PC 10)
          </Button>
        </div>
      </Panel>

      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {game.hand.map((id, slot) => {
          const def = id ? POLICY_BY_ID[id] : undefined;
          if (!id || !def) {
            return (
              <div
                key={`slot-${slot}`}
                className="flex min-h-[132px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-3 text-center"
              >
                <span className="text-[10px] text-slate-600">빈 슬롯 {slot + 1}</span>
                <span className="mt-1 text-[10px] text-slate-500">시간이 흐르면 카드가 들어옵니다</span>
              </div>
            );
          }
          return (
            <PolicyCard
              key={`slot-${slot}`}
              def={def}
              pc={pc}
              cash={game.regions.find((r) => r.id === game.player.regionId)!.cash}
              onPlay={() => playCard(id)}
            />
          );
        })}
      </div>

      <Panel title="사용 가능한 전체 카드" pad={false}>
        <div className="max-h-64 overflow-y-auto p-2">
          <div className="grid gap-1 sm:grid-cols-2">
            {Object.values(POLICY_BY_ID)
              .filter((p) => !p.presidentialOnly)
              .map((p) => {
                const cd = game.policyCooldowns[p.id] ?? 0;
                const left = Math.max(0, cd - game.absoluteDay);
                return (
                  <div key={p.id} className="flex items-center justify-between rounded-lg bg-white/5 px-2 py-1 text-[10px]">
                    <span className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full" style={{ background: CAT_COLOR[p.category] }} />
                      <span className="text-slate-200">{p.name}</span>
                      <span className="text-slate-500">PC {p.pc}</span>
                    </span>
                    <span className={left > 0 ? 'text-slate-600' : 'text-emerald-400'}>{left > 0 ? `${left}일` : '가능'}</span>
                  </div>
                );
              })}
          </div>
        </div>
      </Panel>
    </div>
  );
}

function PolicyCard({ def, pc, cash, onPlay }: { def: PolicyDef; pc: number; cash: number; onPlay: () => void }) {
  const color = CAT_COLOR[def.category] ?? '#38BDF8';
  const canPlay = pc >= def.pc && (!def.cost || cash >= def.cost);
  return (
    <div className="animate-pop flex flex-col rounded-2xl border bg-white/5 p-3" style={{ borderColor: `${color}55` }}>
      <div className="flex items-start justify-between">
        <div>
          <div className="text-[9px]" style={{ color }}>
            {CAT_NAME[def.category]}
          </div>
          <div className="text-sm font-black text-slate-50">{def.name}</div>
        </div>
        <div className="rounded-lg px-1.5 py-0.5 text-[10px] font-bold" style={{ background: `${color}22`, color }}>
          PC {def.pc}
        </div>
      </div>
      <p className="mt-1 flex-1 text-[11px] leading-snug text-slate-400">{def.desc}</p>
      <div className="mt-1.5 flex flex-wrap gap-1">
        {def.cost ? <Chip color="#F87171">-{def.cost}억</Chip> : null}
        {def.cash ? <Chip color="#34D399">+{def.cash}억</Chip> : null}
        {def.monthlyCost ? <Chip color="#F87171">{def.monthlyCost > 0 ? '-' : '+'}{Math.abs(def.monthlyCost)}억/월</Chip> : null}
        {def.approval ? <Chip color={def.approval > 0 ? '#34D399' : '#F87171'}>지지 {def.approval > 0 ? '+' : ''}{def.approval}%p</Chip> : null}
        {def.days ? <Chip>{def.days}일 지속</Chip> : null}
        <Chip>쿨 {def.cooldown}일</Chip>
      </div>
      <div className="mt-1 text-[10px] text-amber-300/80">부작용 · {def.side}</div>
      <Button variant={canPlay ? 'primary' : 'default'} disabled={!canPlay} onClick={onPlay} className="mt-2 w-full py-1.5">
        {canPlay ? '발동' : pc < def.pc ? '정치자본 부족' : '예산 부족'}
      </Button>
      <div className={cx('mt-1 text-center text-[9px]', canPlay ? 'text-slate-500' : 'text-slate-600')}>카드는 발동 후 덱 아래로 돌아갑니다</div>
    </div>
  );
}
