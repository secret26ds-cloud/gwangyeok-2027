import { useMemo, useState } from 'react';
import type { BuildingCategory, GameState } from '../sim/types';
import { BUILDING_DEFS, CATEGORY_META } from '../data/buildings';
import { REGION_BY_ID } from '../data/regions';
import { buildCost, canBuild, freeSlots } from '../sim/ai';
import { useGame } from '../store/gameStore';
import { Button, Modal, Chip, cx, fmt } from './ui';

export function BuildModal({ game }: { game: GameState }) {
  const open = useGame((s) => s.buildOpen);
  const setOpen = useGame((s) => s.setBuildOpen);
  const build = useGame((s) => s.build);
  const [cat, setCat] = useState<BuildingCategory>('industry');
  const [onlyAffordable, setOnlyAffordable] = useState(false);

  const region = game.regions.find((r) => r.id === game.player.regionId)!;
  const list = useMemo(
    () => BUILDING_DEFS.filter((b) => b.category === cat && (!onlyAffordable || canBuild(game, region, b.id).ok)),
    [cat, onlyAffordable, game, region],
  );

  return (
    <Modal open={open} onClose={() => setOpen(false)} title={`건설 · ${REGION_BY_ID[region.defId]?.short ?? region.id} (여유 슬롯 ${freeSlots(region)})`} wide>
      <div className="mb-2 flex flex-wrap gap-1">
        {CATEGORY_META.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCat(c.id)}
            className={cx(
              'rounded-lg px-2.5 py-1 text-[11px] font-semibold',
              cat === c.id ? 'bg-sky-500 text-white' : 'bg-white/5 text-slate-300 hover:bg-white/15',
            )}
          >
            {c.icon} {c.name}
          </button>
        ))}
        <label className="ml-auto flex items-center gap-1 text-[10px] text-slate-400">
          <input type="checkbox" checked={onlyAffordable} onChange={(e) => setOnlyAffordable(e.target.checked)} />
          건설 가능만
        </label>
      </div>

      <div className="grid gap-1.5 sm:grid-cols-2">
        {list.map((b) => {
          const check = canBuild(game, region, b.id);
          const cost = buildCost(game, region, b.id);
          return (
            <div
              key={b.id}
              className={cx(
                'rounded-xl border p-2.5',
                check.ok ? 'border-white/10 bg-white/5' : 'border-white/5 bg-black/20 opacity-70',
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[12px] font-bold text-slate-100">{b.name}</span>
                    <span className="rounded bg-white/10 px-1 text-[9px] text-slate-400">{b.id}</span>
                  </div>
                  <div className="text-[10px] leading-snug text-slate-400">{b.desc}</div>
                </div>
                <Button
                  variant={check.ok ? 'primary' : 'default'}
                  disabled={!check.ok}
                  onClick={() => {
                    build(b.id);
                    setOpen(false);
                  }}
                  className="shrink-0 px-2 py-1 text-[10px]"
                >
                  {fmt(cost)}억
                </Button>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1">
                <Chip>{b.days}일</Chip>
                <Chip>슬롯 {b.slots}</Chip>
                <Chip>유지 {b.upkeep}/월</Chip>
                {Object.entries(b.effect)
                  .filter(([, v]) => typeof v === 'number' && Math.abs(Number(v)) >= 1)
                  .slice(0, 4)
                  .map(([k, v]) => (
                    <Chip key={k} color={Number(v) >= 0 ? '#34D399' : '#F87171'}>
                      {labelOf(k)} {Number(v) > 0 ? '+' : ''}
                      {String(v)}
                    </Chip>
                  ))}
              </div>
              {b.req && (
                <div className="mt-1 text-[9px] text-slate-500">
                  요건: {Object.entries(b.req).map(([k, v]) => `${labelOf(k)} ${v}`).join(' · ')}
                </div>
              )}
              {!check.ok && <div className="mt-0.5 text-[9px] text-red-400">{check.reason}</div>}
            </div>
          );
        })}
      </div>
    </Modal>
  );
}

function labelOf(key: string): string {
  const map: Record<string, string> = {
    economy: '경제',
    jobs: '고용',
    env: '환경',
    safety: '치안',
    tourism: '관광',
    culture: '문화',
    welfare: '복지',
    happiness: '행복',
    chaos: '혼란',
    medical: '의료',
    edu: '교육',
    housing: '주거',
    humanCapital: '인적',
    power: '전력',
    logistics: '물류',
    disaster: '재난',
    corruptionPerYear: '부패',
    politicalCapital: '정치',
    approval: '지지',
    road: '도로',
    rail: '철도',
    port: '항만',
    air: '공항',
    water: '수도',
    telecom: '통신',
  };
  return map[key] ?? key;
}
