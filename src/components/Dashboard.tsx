import type { BuildingDef, GameState, RegionState } from '../sim/types';
import { REGION_BY_ID } from '../data/regions';
import { BUILDING_BY_ID, CATEGORY_META } from '../data/buildings';
import { housingIndex, humanCapital, infraScore, upkeepLevelFactor, unitCostOf } from '../sim/economy';
import { BALANCE } from '../data/balance';
import { slotsTotalOf, slotsUsed } from '../sim/ai';
import { evaluateCrisis } from '../sim/engine';
import { COMPANY_BY_ID } from '../data/companies';
import { useGame } from '../store/gameStore';
import { Bar, Button, Chip, Panel, Sparkline, Stat, cx, fmt } from './ui';

const CATEGORY_HEX: Record<string, string> = {
  industry: '#F59E0B',
  housing: '#38BDF8',
  transport: '#22D3EE',
  security: '#818CF8',
  welfare: '#F472B6',
  tourism: '#34D399',
  energy: '#FACC15',
};

const EFFECT_LABEL: Record<string, string> = {
  housing: '주거',
  economy: '경제',
  jobs: '일자리',
  safety: '치안',
  env: '환경',
  tourism: '관광',
  welfare: '복지',
  happiness: '행복',
  culture: '문화',
  medical: '의료',
  edu: '교육',
  chaos: '혼잡',
  humanCapital: '인적',
  logistics: '물류',
  disaster: '재난',
  approval: '지지',
  politicalCapital: '정치',
};

/** 타일 대표 효과 — 값이 가장 큰 항목 하나 */
function primaryEffect(bd: BuildingDef, level: number): { label: string; text: string } | null {
  let best: { key: string; value: number } | null = null;
  for (const [key, value] of Object.entries(bd.effect)) {
    if (typeof value !== 'number' || !EFFECT_LABEL[key]) continue;
    if (!best || Math.abs(value) > Math.abs(best.value)) best = { key, value };
  }
  if (!best) return null;
  const scaled = best.value * (1 + 0.6 * (level - 1));
  const sign = scaled > 0 ? '+' : '';
  return { label: EFFECT_LABEL[best.key], text: `${sign}${Math.round(scaled * 10) / 10}` };
}

function monthlyUpkeep(bd: BuildingDef, level: number, region: RegionState): number {
  return bd.upkeep * upkeepLevelFactor(level) * unitCostOf(region) * BALANCE.finance.upkeepCoef;
}

export function Dashboard({ game }: { game: GameState }) {
  const region = game.regions.find((r) => r.id === game.player.regionId)!;
  const setBuildOpen = useGame((s) => s.setBuildOpen);
  const upgrade = useGame((s) => s.upgrade);
  const demolish = useGame((s) => s.demolish);
  const cancelBuild = useGame((s) => s.cancelBuild);
  const showToast = useGame((s) => s.showToast);

  const def = REGION_BY_ID[region.defId];
  const used = slotsUsed(region);
  const totalSlots = Math.max(region.slotsTotal, slotsTotalOf(region));
  const free = Math.max(0, totalSlots - used);
  const net = region.monthlyIncome - region.monthlyCost;
  const occupancy = Math.min(100, (region.pop / region.housing) * 100);

  return (
    <div className="space-y-3">
      <Panel className="overflow-hidden" pad={false}>
        <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-sky-500/15 to-transparent px-3 py-2.5 sm:px-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-black sm:text-lg">{def.name}</h1>
              <Chip color="#FCD34D">내 도시</Chip>
              {!region.isPlayer && <Chip color="#94A3B8">야인 · AI 집행</Chip>}
            </div>
            <div className="text-[11px] text-slate-400">
              {game.player.name} · {game.parties.find((p) => p.id === region.mayor.partyId)?.name} · {def.catchphrase}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-slate-400">시장 지지율</div>
            <div className="text-lg font-black tabular-nums text-sky-300">{game.player.approval.toFixed(1)}%</div>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 px-3 py-2.5 sm:grid-cols-6 sm:px-4">
          <Stat label="인구" value={`${fmt(region.pop, 1)}만`} sub={`주거 ${fmt(region.housing, 1)}만`} tone={region.pop > region.housing ? 'warn' : 'default'} />
          <Stat label="경제" value={region.economy.toFixed(0)} sub={`기반 ${infraScore(region).toFixed(0)}`} tone={region.economy >= 110 ? 'good' : 'default'} />
          <Stat label="치안" value={region.safety.toFixed(0)} tone={region.safety < 45 ? 'bad' : 'default'} />
          <Stat label="환경" value={region.env.toFixed(0)} tone={region.env < 45 ? 'bad' : region.env > 75 ? 'good' : 'default'} />
          <Stat label="관광" value={region.tourism.toFixed(0)} tone={region.tourism > 85 ? 'good' : 'default'} />
          <Stat label="행복" value={region.happiness.toFixed(0)} tone={region.happiness < 45 ? 'bad' : region.happiness > 70 ? 'good' : 'default'} />
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 px-3 pb-3 text-[11px] text-slate-400 sm:grid-cols-4 sm:px-4">
          <div className="flex justify-between">
            <span>혼란도</span>
            <span className={cx('font-semibold tabular-nums', region.chaos > 55 ? 'text-red-400' : region.chaos > 38 ? 'text-amber-300' : 'text-slate-200')}>
              {region.chaos.toFixed(0)}
            </span>
          </div>
          <div className="flex justify-between">
            <span>실업률</span>
            <span className="font-semibold tabular-nums text-slate-200">{region.unemployment.toFixed(1)}%</span>
          </div>
          <div className="flex justify-between">
            <span>물가</span>
            <span className="font-semibold tabular-nums text-slate-200">{region.prices.toFixed(1)}%</span>
          </div>
          <div className="flex justify-between">
            <span>인적자본</span>
            <span className="font-semibold tabular-nums text-slate-200">{humanCapital(region).toFixed(0)}</span>
          </div>
        </div>
        <div className="px-3 pb-3 sm:px-4">
          <Bar
            value={occupancy}
            max={100}
            color={occupancy > 100 ? '#EF4444' : occupancy > 95 ? '#F59E0B' : '#22C55E'}
            label={`주거 여유 (${housingIndex(region).toFixed(0)}점)`}
            showValue={`${fmt(region.pop, 1)} / ${fmt(region.housing, 1)}만`}
          />
        </div>
      </Panel>

      <CrisisBanner game={game} />

      <div className="grid gap-3 lg:grid-cols-2">
        <Panel title="재정" right={<span className={cx('text-xs font-bold tabular-nums', net >= 0 ? 'text-emerald-400' : 'text-red-400')}>{net >= 0 ? '+' : ''}{fmt(net)}억/월</span>}>
          <div className="grid grid-cols-3 gap-2">
            <Stat label="현금" value={`${fmt(region.cash)}억`} tone={region.cash < 50 ? 'warn' : 'default'} />
            <Stat label="부채" value={`${fmt(region.debt)}억`} sub={`신용 ${region.credit}`} tone={region.debt > region.monthlyIncome * 12 * 2 ? 'bad' : 'default'} />
            <Stat label="지지율" value={`${game.player.approval.toFixed(1)}%`} tone={game.player.approval > 45 ? 'good' : game.player.approval < 30 ? 'bad' : 'default'} />
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl bg-black/25 p-2">
              <div className="mb-1 text-[10px] font-semibold text-slate-400">세입 {fmt(region.monthlyIncome)}억</div>
              <Line label="지방세" value={region.incomeParts.tax} max={region.monthlyIncome} color="#38BDF8" />
              <Line label="교부금" value={region.incomeParts.subsidy} max={region.monthlyIncome} color="#A78BFA" />
              <Line label="관광" value={region.incomeParts.tourism} max={region.monthlyIncome} color="#34D399" />
              <Line label="공기업·교역" value={region.incomeParts.utility + region.incomeParts.trade} max={region.monthlyIncome} color="#FBBF24" />
            </div>
            <div className="rounded-xl bg-black/25 p-2">
              <div className="mb-1 text-[10px] font-semibold text-slate-400">세출 {fmt(region.monthlyCost)}억</div>
              <Line label="유지비" value={region.costParts.upkeep} max={region.monthlyCost} color="#F87171" />
              <Line label="인건비" value={region.costParts.staff} max={region.monthlyCost} color="#FB923C" />
              <Line label="행정·복지" value={region.costParts.admin} max={region.monthlyCost} color="#FBBF24" />
              <Line label="이자" value={region.costParts.interest} max={region.monthlyCost} color="#E879F9" />
              <Line label="정책" value={region.costParts.policy} max={region.monthlyCost} color="#94A3B8" />
            </div>
          </div>
          <div className="mt-2 rounded-xl bg-black/20 p-2">
            <div className="mb-0.5 text-[10px] text-slate-500">월 순현금 추이</div>
            <Sparkline data={region.netHistory.slice(-36)} color={net >= 0 ? '#34D399' : '#F87171'} />
          </div>
        </Panel>

        <Panel
          title={`부지 슬롯 ${used}/${totalSlots}`}
          right={
            <Button variant="primary" onClick={() => setBuildOpen(true)} className="px-2 py-1 text-[11px]">
              + 건설
            </Button>
          }
        >
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 lg:grid-cols-3">
            {region.buildings.map((b) => {
              const bd = BUILDING_BY_ID[b.defId];
              const meta = CATEGORY_META.find((c) => c.id === bd?.category);
              const hex = CATEGORY_HEX[bd?.category ?? 'industry'] ?? '#38BDF8';
              const eff = bd ? primaryEffect(bd, b.level) : null;
              const upkeep = bd ? monthlyUpkeep(bd, b.level, region) : 0;
              const upgrading = region.constructions.some((c) => c.kind === 'upgrade' && (c.targetUid ?? c.uid) === b.uid);
              const canUpgrade = b.level < 3;
              return (
                <button
                  key={b.uid}
                  type="button"
                  title={`${bd?.name} Lv.${b.level} · 상태 ${b.condition}%\n유지비 ${upkeep.toFixed(1)}억/월\n좌클릭 = 업그레이드 / 우클릭 = 철거`}
                  onClick={() => {
                    if (upgrading) {
                      showToast('이미 업그레이드 공사 중입니다');
                      return;
                    }
                    if (!canUpgrade) {
                      showToast('최대 레벨(Lv.3)입니다');
                      return;
                    }
                    if (confirm(`${bd?.name} Lv.${b.level} → Lv.${b.level + 1} 증축\n건설비 80% · 효과 +60% · 유지비 증가`)) upgrade(b.uid);
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    if (confirm(`${bd?.name} 철거? (건설비 30% 회수, 환경 -2)`)) demolish(b.uid);
                  }}
                  className="relative flex min-h-[82px] flex-col items-start justify-between overflow-hidden rounded-xl border p-1.5 text-left transition hover:brightness-125"
                  style={{ borderColor: `${hex}55`, background: `linear-gradient(155deg, ${hex}26, rgba(255,255,255,0.03) 70%)` }}
                >
                  <span className="absolute right-1 top-1 rounded bg-black/45 px-1 text-[8px] font-bold tabular-nums text-amber-300">
                    Lv.{b.level}
                  </span>
                  <span className="text-[13px] leading-none">{meta?.icon ?? '🏢'}</span>
                  <span className="mt-0.5 line-clamp-2 text-[9px] font-semibold leading-tight text-slate-100">{bd?.name}</span>
                  <span className="mt-0.5 flex w-full items-center justify-between text-[8px] tabular-nums">
                    <span style={{ color: hex }}>{eff ? `${eff.label} ${eff.text}` : '효과 —'}</span>
                    <span className="text-slate-400">−{upkeep.toFixed(1)}억</span>
                  </span>
                  {upgrading && (
                    <span className="absolute inset-x-0 bottom-0 bg-sky-500/30 py-0.5 text-center text-[8px] text-sky-100">증축 중</span>
                  )}
                </button>
              );
            })}
            {region.constructions
              .filter((c) => c.kind === 'build')
              .map((c) => {
                const bd = BUILDING_BY_ID[c.defId];
                const meta = CATEGORY_META.find((x) => x.id === bd?.category);
                const hex = CATEGORY_HEX[bd?.category ?? 'industry'] ?? '#38BDF8';
                const pct = 100 - (c.daysLeft / c.totalDays) * 100;
                return (
                  <button
                    key={c.uid}
                    type="button"
                    onClick={() => {
                      if (confirm(`${bd?.name} 건설 취소? (투입비 50% 회수)`)) cancelBuild(c.uid);
                    }}
                    className="relative flex min-h-[82px] flex-col items-start justify-between overflow-hidden rounded-xl border border-dashed border-sky-400/50 bg-sky-500/10 p-1.5 text-left"
                  >
                    <span className="text-[13px] leading-none opacity-70">{meta?.icon ?? '🏗️'}</span>
                    <span className="mt-0.5 line-clamp-2 text-[9px] leading-tight text-sky-100">{bd?.name}</span>
                    <span className="text-[8px] tabular-nums text-sky-300">공사 D-{c.daysLeft}</span>
                    <span className="absolute inset-x-0 bottom-0 h-1 bg-white/10">
                      <span className="block h-full" style={{ width: `${pct}%`, background: hex }} />
                    </span>
                  </button>
                );
              })}
            {Array.from({ length: Math.min(12, free) }).map((_, i) => (
              <button
                key={`empty-${i}`}
                type="button"
                onClick={() => setBuildOpen(true)}
                className="flex min-h-[82px] items-center justify-center rounded-xl border border-dashed border-white/15 text-lg text-slate-600 hover:border-sky-400 hover:text-sky-400"
              >
                +
              </button>
            ))}
          </div>
          <div className="mt-2 flex flex-wrap gap-1 text-[10px] text-slate-500">
            <span>여유 {free}칸</span>
            <span>· 건설 중 {region.constructions.length}/3</span>
            <span>· 탭 = 업그레이드 / 길게(우클릭) = 철거</span>
          </div>
        </Panel>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Panel title="진행 중 공사">
          {region.constructions.length === 0 ? (
            <p className="text-[11px] text-slate-500">진행 중인 공사가 없습니다. [+ 건설]로 시작하세요.</p>
          ) : (
            <ul className="space-y-2">
              {region.constructions.map((c) => {
                const bd = BUILDING_BY_ID[c.defId];
                return (
                  <li key={c.uid}>
                    <div className="mb-0.5 flex justify-between text-[11px]">
                      <span className="text-slate-200">
                        {bd?.name}
                        {c.kind === 'upgrade' && <span className="ml-1 text-amber-300">Lv.{c.targetLevel} 증축</span>}
                      </span>
                      <span className="tabular-nums text-slate-400">
                        {c.totalDays - c.daysLeft}/{c.totalDays}일
                      </span>
                    </div>
                    <Bar value={c.totalDays - c.daysLeft} max={c.totalDays} height={4} color="#38BDF8" />
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel title={`유치 기업 ${region.companies.length}`}>
          {region.companies.length === 0 ? (
            <p className="text-[11px] text-slate-500">아직 유치한 기업이 없습니다. 기업 제안은 무작위로 도착합니다.</p>
          ) : (
            <ul className="space-y-1.5">
              {region.companies.map((c) => (
                <li key={c.uid} className="flex items-center justify-between rounded-lg bg-white/5 px-2 py-1.5 text-[11px]">
                  <div>
                    <div className="font-semibold text-slate-200">{companyName(c.companyId)}</div>
                    <div className="text-[10px] text-slate-500">
                      {c.stage === 'building' ? `착공 D-${c.daysLeft}` : `가동 중 · 세수 +${c.tax}억/월`}
                    </div>
                  </div>
                  <Chip color={c.stage === 'operating' ? '#34D399' : '#38BDF8'}>{c.stage === 'operating' ? '가동' : '건설'}</Chip>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title="지금 할 수 있는 일">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Button variant="primary" onClick={() => setBuildOpen(true)}>
            🏗️ 건설
          </Button>
          <Button onClick={() => useGame.getState().setTab('policy')}>🃏 정책 카드</Button>
          <Button onClick={() => useGame.getState().setTab('map')} disabled={region.isPlayer}>
            🗺️ 전국 지도
          </Button>
          <Button
            onClick={() => {
              showToast('여론조사는 매월 갱신됩니다. 뉴스 티커를 확인하세요.');
            }}
          >
            📊 여론조사
          </Button>
        </div>
        <div className="mt-2 flex flex-wrap gap-1 text-[10px] text-slate-500">
          {region.modifiers.slice(0, 6).map((m) => (
            <span key={m.id} className="rounded bg-white/5 px-1.5 py-0.5">
              {m.label} {m.daysLeft < 9000 ? `${m.daysLeft}일` : ''}
            </span>
          ))}
        </div>
      </Panel>
    </div>
  );
}

function Line({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  return (
    <div className="mb-1">
      <div className="flex justify-between text-[10px] text-slate-400">
        <span>{label}</span>
        <span className="tabular-nums">{fmt(value, 1)}</span>
      </div>
      <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full" style={{ width: `${Math.min(100, (value / Math.max(1, max)) * 100)}%`, background: color }} />
      </div>
    </div>
  );
}

function companyName(id: string): string {
  return COMPANY_BY_ID[id]?.name ?? id;
}

/** 부채·부패·도시 파탄 위기 경보 — 방치하면 지지율이 매달 깎이고 탄핵 소추로 이어진다 */
function CrisisBanner({ game }: { game: GameState }) {
  const info = evaluateCrisis(game);
  if (info.severity === 0) return null;
  const tone = info.severity >= 3 ? 'border-red-500/50 bg-red-500/15 text-red-200' : info.severity === 2 ? 'border-orange-500/40 bg-orange-500/10 text-orange-200' : 'border-amber-500/40 bg-amber-500/10 text-amber-200';
  const label = info.severity >= 3 ? '파탄 직전' : info.severity === 2 ? '위기' : '주의';
  return (
    <div className={cx('rounded-xl border px-3 py-2 text-[11px]', tone)}>
      <div className="flex flex-wrap items-center justify-between gap-1">
        <span className="font-bold">
          ⚠ {label} · {game.crisis.months}개월째
        </span>
        <span className="text-[10px] opacity-80">
          지지율 {game.player.approval.toFixed(1)}% · 통과 위험 {Math.round(info.risk * 100)}%
        </span>
      </div>
      <div className="mt-0.5 text-[10px] opacity-90">{info.reasons.join(' · ')}</div>
      <div className="mt-0.5 text-[10px] opacity-70">
        방치하면 매달 지지율이 크게 깎이고, 임계치를 넘으면 탄핵 소추·불신임 투표가 발동합니다.
      </div>
    </div>
  );
}
