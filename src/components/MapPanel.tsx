import type { GameState } from '../sim/types';
import { REGION_BY_ID } from '../data/regions';
import { BUILDING_BY_ID } from '../data/buildings';
import { corruptionTier } from '../sim/corruption';
import { attraction, housingIndex, humanCapital, infraScore } from '../sim/economy';
import { PARTY_COLOR } from '../data/parties';
import { Bar, Button, Chip, Panel, cx, fmt } from './ui';
import { useGame } from '../store/gameStore';

export function MapPanel({ game, selected }: { game: GameState; selected: string | null }) {
  const selectRegion = useGame((s) => s.selectRegion);
  const setTab = useGame((s) => s.setTab);
  const id = selected ?? game.player.regionId;
  const r = game.regions.find((x) => x.id === id)!;
  const def = REGION_BY_ID[id];
  const party = game.parties.find((p) => p.id === r.mayor.partyId);
  const tier = corruptionTier(party?.corruption ?? 0);

  return (
    <Panel title={`${def.name} ${r.isPlayer ? '· 내 도시' : '· AI 경영'}`} right={<Chip color={party?.color}>{party?.name}</Chip>}>
      <div className="text-[11px] text-slate-400">
        {r.mayor.name} · {def.catchphrase}
      </div>
      <div className="mt-2 grid grid-cols-4 gap-1.5 text-center">
        <Mini label="인구" value={`${fmt(r.pop, 1)}만`} />
        <Mini label="경제" value={r.economy.toFixed(0)} />
        <Mini label="치안" value={r.safety.toFixed(0)} />
        <Mini label="환경" value={r.env.toFixed(0)} />
      </div>
      <div className="mt-1 grid grid-cols-4 gap-1.5 text-center">
        <Mini label="관광" value={r.tourism.toFixed(0)} />
        <Mini label="혼란" value={r.chaos.toFixed(0)} />
        <Mini label="행복" value={r.happiness.toFixed(0)} />
        <Mini label="주거" value={housingIndex(r).toFixed(0)} />
      </div>

      <div className="mt-3 space-y-1">
        <div className="text-[10px] font-semibold text-slate-400">정당 지지율</div>
        {game.parties.map((p) => (
          <div key={p.id} className="flex items-center gap-1.5">
            <span className="w-12 shrink-0 text-[10px]" style={{ color: p.color }}>
              {p.short}
            </span>
            <div className="flex-1">
              <Bar value={r.support[p.id] ?? 0} max={100} height={4} color={p.color} />
            </div>
            <span className="w-9 text-right text-[9px] tabular-nums text-slate-400">{(r.support[p.id] ?? 0).toFixed(1)}</span>
          </div>
        ))}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-1 text-[10px] text-slate-400">
        <span>기반시설 {infraScore(r).toFixed(0)}</span>
        <span>인적자본 {humanCapital(r).toFixed(0)}</span>
        <span>정주매력 {attraction(r).toFixed(1)}</span>
        <span className={tier.color}>부패 {tier.name}</span>
      </div>

      <div className="mt-2 rounded-lg bg-black/25 p-2 text-[10px] text-slate-400">
        <div className="mb-1 font-semibold text-slate-300">주요 건물</div>
        <div className="flex flex-wrap gap-1">
          {r.buildings.slice(0, 8).map((b) => (
            <span key={b.uid} className="rounded bg-white/5 px-1 py-0.5">
              {BUILDING_BY_ID[b.defId]?.name}
            </span>
          ))}
          {r.buildings.length > 8 && <span className="px-1">+{r.buildings.length - 8}</span>}
        </div>
      </div>

      <div className="mt-2 flex gap-1.5">
        {!r.isPlayer && (
          <Button onClick={() => selectRegion(r.id)} className="flex-1 py-1.5 text-[10px]">
            이 도시 계속 보기
          </Button>
        )}
        <Button onClick={() => setTab('city')} variant={r.isPlayer ? 'primary' : 'default'} className="flex-1 py-1.5 text-[10px]">
          {r.isPlayer ? '내 도시 대시보드' : '내 도시로'}
        </Button>
      </div>
      <div className={cx('mt-1 text-center text-[9px]', party && party.corruption >= 80 ? 'text-red-400' : 'text-slate-600')}>
        {party && party.corruption >= 80 ? '이 정당은 부정선거 위험 구간입니다' : `이 도시 부패 ${party?.corruption.toFixed(0) ?? 0} · ${PARTY_COLOR[party?.id ?? ''] ? '' : ''}`}
      </div>
    </Panel>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-black/25 py-1">
      <div className="text-[9px] text-slate-500">{label}</div>
      <div className="text-[12px] font-bold tabular-nums text-slate-100">{value}</div>
    </div>
  );
}
