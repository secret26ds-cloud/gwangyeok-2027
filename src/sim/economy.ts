import type { EffectBlock, GameState, InfraKey, RegionState, WorldIndices } from './types';
import { BUILDING_BY_ID } from '../data/buildings';
import { BALANCE, CREDIT_TABLE, INFRA_WEIGHTS } from '../data/balance';
import { REGION_EDGES } from '../data/regions';
import { clamp, hashSeed, Rng } from './rng';

const EFFECT_KEYS: (keyof EffectBlock)[] = [
  'economy', 'jobs', 'env', 'safety', 'tourism', 'culture', 'welfare', 'happiness',
  'medical', 'edu', 'housing', 'humanCapital', 'power', 'logistics', 'disaster',
  'corruptionPerYear', 'politicalCapital', 'approval',
];

export function conditionFactor(condition: number): number {
  if (condition >= 50) return 1;
  if (condition >= 30) return 0.6;
  return 0.3;
}

export function levelFactor(level: number): number {
  return 1 + 0.6 * (level - 1);
}

/** 유지비용 레벨 계수 — 업그레이드하면 효과보다 비용이 더 빨리 늘어난다 */
export function upkeepLevelFactor(level: number): number {
  return 1 + BALANCE.finance.upkeepLevelStep * (level - 1);
}

/**
 * 정책 카드 월 지출 보정 — 정책비는 억 단위 고정값이라 소규모 권역에선 세입 대비 과도해진다.
 * 세입 450억을 기준으로 100%, 작은 권역은 최대 32%까지 맞춰
 * "비싼 카드 1장은 감당, 여러 장 돌리면 적자"가 되게 폭을 맞춘다.
 */
export function policyCostScale(income: number): number {
  const { policyScaleDiv, policyScaleMin, policyScaleMax } = BALANCE.finance;
  return clamp(income / policyScaleDiv, policyScaleMin, policyScaleMax);
}

/** 관광 성수기 계수 — 6~8월 성수기, 12~2월 비수기 */
export function tourismSeason(month: number): number {
  const table = [0.72, 0.7, 0.82, 0.92, 1.05, 1.18, 1.25, 1.22, 1.02, 0.95, 0.8, 0.75];
  return table[((month - 1) % 12 + 12) % 12];
}

/** 건물 하나의 효과 기여도 */
export function buildingContribution(r: RegionState, defId: string, level: number, condition: number): EffectBlock {
  const def = BUILDING_BY_ID[defId];
  if (!def) return {};
  const factor = levelFactor(level) * conditionFactor(condition);
  const out: EffectBlock = {};
  for (const key of EFFECT_KEYS) {
    const v = def.effect[key];
    if (typeof v === 'number') (out as Record<string, number>)[key] = v * factor;
  }
  return out;
}

/** 건물 + 지속 효과(정책·국제정세)의 총합 */
export function totalEffect(r: RegionState): EffectBlock {
  const out: Record<string, number> = {};
  for (const b of r.buildings) {
    const c = buildingContribution(r, b.defId, b.level, b.condition);
    for (const [k, v] of Object.entries(c)) out[k] = (out[k] ?? 0) + (v ?? 0);
  }
  for (const m of r.modifiers) {
    for (const key of EFFECT_KEYS) {
      const v = m.effect[key];
      if (typeof v === 'number') out[key as string] = (out[key as string] ?? 0) + v;
    }
  }
  return out as EffectBlock;
}

/** 초기값(base) 대비 변화량 */
export function effectDelta(r: RegionState, key: keyof EffectBlock): number {
  const total = totalEffect(r);
  const t = (total[key] as number | undefined) ?? 0;
  const b = (r.baseEffect[key] as number | undefined) ?? 0;
  return t - b;
}

export function effectTotal(r: RegionState, key: keyof EffectBlock): number {
  const total = totalEffect(r);
  return (total[key] as number | undefined) ?? 0;
}

/** 기반시설 종합 (기획서 8.2⑦) */
export function infraScore(r: RegionState): number {
  let sum = 0;
  for (const key of Object.keys(INFRA_WEIGHTS) as InfraKey[]) {
    let grade = r.infra[key];
    if (key === 'port' && grade === 0) {
      // 내륙 권역은 인접 권역 항만 - 1 로 대체
      const neighbors = REGION_EDGES.filter((e) => e.a === r.defId || e.b === r.defId).map((e) =>
        e.a === r.defId ? e.b : e.a,
      );
      const ports = r.infra.port;
      let best = ports;
      for (const _ of neighbors) best = Math.max(best, 0);
      grade = Math.max(0, Math.min(r.infra.port, neighbors.length ? 1 : 0));
    }
    sum += INFRA_WEIGHTS[key] * (grade / 3);
  }
  return 100 * sum;
}

/** 인적자본 (기획서 8.2⑥ 변형) */
export function humanCapital(r: RegionState): number {
  let count = 0;
  for (const b of r.buildings) {
    if (['E06', 'E03', 'A05', 'A11'].includes(b.defId)) count += levelFactor(b.level) * conditionFactor(b.condition);
  }
  const hc = 100 + 5 * count + (r.infra.edu - 3) * 8 + effectDelta(r, 'humanCapital') * 0.6;
  return clamp(hc, 40, 220);
}

export function housingIndex(r: RegionState): number {
  const hr = r.pop > 0 ? (r.housing - r.pop) / r.pop : 0;
  return clamp(50 + 250 * hr, 0, 100);
}

/** 정주매력 A (기획서 8.2⑧) */
export function attraction(r: RegionState): number {
  const hg = housingIndex(r);
  let a =
    50 +
    0.3 * (r.economy - 100) +
    0.18 * (hg - 50) +
    0.12 * (r.safety - 50) +
    0.08 * (r.env - 50) +
    0.08 * (r.tourism - 60) +
    0.12 * (50 - r.chaos) +
    0.08 * (r.happiness - 50);
  a += effectDelta(r, 'approval') * 0.5;
  return a;
}

export function unemployment(r: RegionState): number {
  const ue =
    4.2 +
    0.03 * (100 - r.economy) +
    0.02 * (r.chaos - 20) -
    effectDelta(r, 'jobs') * 0.9 -
    effectDelta(r, 'economy') * 0.02;
  return clamp(ue, 1.5, 15);
}

export function prices(r: RegionState, w: WorldIndices): number {
  const pi =
    2.0 +
    0.02 * (w.oil - 100) +
    0.008 * (r.economy - 100) -
    0.3 * (w.rate - 3.0) +
    0.1 -
    effectDelta(r, 'logistics') * 0.01;
  return clamp(pi, -1.5, 15);
}

export function hasModifier(r: RegionState, id: string): boolean {
  return r.modifiers.some((m) => m.id === id);
}

/** 세율 계수: P01/P02 등 조세 카드 반영 */
export function taxMultiplier(r: RegionState): number {
  let m = 1;
  if (hasModifier(r, 'P01')) m *= 0.85;
  if (hasModifier(r, 'P02')) m *= 1.15;
  if (hasModifier(r, 'P03')) m *= 0.91;
  if (hasModifier(r, 'P04')) m *= 1.11;
  return m;
}

/**
 * 경제지수 → 세수 계수. 지수가 125를 넘으면 세수 증가가 둔해진다(한계세수 체감).
 * 장기 순방위에서 도시가 부유해질수록 흑자가 무한정 커지는 것을 막는다.
 */
export function taxBaseFactor(r: RegionState): number {
  const raw = r.economy / 100;
  const cap = BALANCE.finance.taxEconomyCap;
  if (raw <= cap) return raw;
  return cap + (raw - cap) * 0.35;
}

export function corruptionPenalty(corruption: number): { tax: number; build: number; chaos: number; support: number } {
  if (corruption < 20) return { tax: -0.02, build: -0.05, chaos: -2, support: 0.3 };
  if (corruption < 40) return { tax: 0, build: 0, chaos: 0, support: 0 };
  if (corruption < 60) return { tax: 0.03, build: 0.05, chaos: 3, support: -0.3 };
  if (corruption < 80) return { tax: 0.08, build: 0.12, chaos: 8, support: -1.0 };
  return { tax: 0.15, build: 0.25, chaos: 15, support: -2.5 };
}

export function creditOf(debt: number, annualIncome: number): { grade: string; rate: number } {
  const ratio = annualIncome > 0 ? debt / annualIncome : 0;
  for (const c of CREDIT_TABLE) {
    if (ratio < c.limit) return { grade: c.grade, rate: c.rate };
  }
  const last = CREDIT_TABLE[CREDIT_TABLE.length - 1];
  return { grade: last.grade, rate: last.rate };
}

export function tourismTagMultiplier(r: RegionState): number {
  const tags = r.defId;
  let m = 1;
  const tagMap: Record<string, number> = {
    jeju: 0.3, gangwon: 0.2, busan: 0.15, jeonnam: 0.15, gyeongbuk: 0.15,
    ulsan: 0, ulleung: 0.3, incheon: 0.05,
  };
  m += tagMap[tags] ?? 0;
  return m;
}

export interface IncomeParts {
  tax: number;
  subsidy: number;
  tourism: number;
  utility: number;
  trade: number;
  total: number;
}

export function computeIncome(game: GameState, r: RegionState): IncomeParts {
  const corruption = game.parties.find((p) => p.id === r.mayor.partyId)?.corruption ?? 20;
  const pen = corruptionPenalty(corruption);
  const bgBonus = r.modifiers.some((m) => m.id === 'bg-business') ? 1.06 : 1;
  const w = game.world.indices;
  const ue = unemployment(r);
  // 세계경기·실업·혼란도에 따라 지방세 징수 실적이 출렁인다
  const cycle = clamp(0.62 + 0.38 * (w.economy / 100), 0.55, 1.4);
  const jobsFactor = 1 - 0.03 * Math.max(0, ue - 4.2);
  const chaosFactor = 1 - 0.004 * Math.max(0, r.chaos - 25);
  const noise = 0.98 + 0.04 * new Rng(hashSeed(game.seed, game.absoluteDay, 63)).next();
  const tax =
    r.pop * BALANCE.finance.taxPerPop * taxBaseFactor(r) * taxMultiplier(r) * (1 - pen.tax) * bgBonus *
    (r.modifiers.some((m) => m.id === 'P25') ? 1.02 : 1) *
    cycle * jobsFactor * chaosFactor * noise;

  let subsidy = 0;
  const baseSubsidy = subsidyBase(r);
  if (baseSubsidy > 0) {
    const ruling = game.parties.find((p) => p.isRuling);
    const playerParty = game.player.partyId;
    let mult = 1;
    if (ruling && ruling.id === playerParty) mult *= 1.05;
    else mult *= 0.92;
    subsidy = baseSubsidy * mult;
  }

  let tourism = 0;
  let utility = 0;
  for (const b of r.buildings) {
    const bd = BUILDING_BY_ID[b.defId];
    if (!bd) continue;
    if (bd.tourismIncome) tourism += bd.tourismIncome * levelFactor(b.level) * conditionFactor(b.condition);
    if (bd.utility) utility += bd.utility * levelFactor(b.level) * conditionFactor(b.condition);
  }
  tourism *=
    (0.5 + 0.5 * (w.tourist / 100)) *
    tourismSeason(game.date.month) *
    tourismTagMultiplier(r) *
    (1 - 0.003 * Math.max(0, r.chaos - 25));

  const trade = tradeIncome(game, r);
  const total = tax + subsidy + tourism + utility + trade;
  return { tax, subsidy, tourism, utility, trade, total };
}

const SUBSIDY_BASE: Record<string, number> = {
  seoul: 0, gyeonggi: 0, incheon: 12, busan: 22, sejong: 30, ulleung: 18,
  chungbuk: 22, chungnam: 20, jeonbuk: 34, jeonnam: 32, gyeongbuk: 26,
  gyeongnam: 18, jeju: 24, gangwon: 30,
};

export function subsidyBase(r: RegionState): number {
  const base = SUBSIDY_BASE[r.defId] ?? 0;
  if (base === 0) return 0;
  return base;
}

/** 도시 간 교역 수입 — 인접 권역과의 물동량 */
export function tradeIncome(game: GameState, r: RegionState): number {
  const edges = REGION_EDGES.filter((e) => e.a === r.defId || e.b === r.defId);
  let sum = 0;
  for (const e of edges) {
    const otherId = e.a === r.defId ? e.b : e.a;
    const other = game.regions.find((x) => x.id === otherId);
    if (!other) continue;
    const flow = Math.sqrt(Math.min(r.pop, other.pop) + 1) / Math.sqrt(e.distance + 1);
    const portBoost = 1 + (r.infra.port + other.infra.port) * 0.05;
    sum += 0.05 * flow * portBoost;
  }
  return sum;
}

export interface CostParts {
  upkeep: number;
  staff: number;
  admin: number;
  interest: number;
  policy: number;
  total: number;
}

export function computeCost(game: GameState, r: RegionState): CostParts {
  const inc = computeIncome(game, r);
  let upkeep = 0;
  for (const b of r.buildings) {
    const bd = BUILDING_BY_ID[b.defId];
    if (!bd) continue;
    upkeep += bd.upkeep * upkeepLevelFactor(b.level) * conditionFactor(b.condition);
  }
  upkeep *= unitCostOf(r) * BALANCE.finance.upkeepCoef;
  // 해가 갈수록 인건비·행정비가 오른다 (임금·공공요금 상승)
  const wageIndex = 1 + BALANCE.finance.wageGrowthPerYear * (game.absoluteDay / 360);
  const staff =
    r.pop *
    BALANCE.finance.staffPerPop *
    (1 + Math.pow(r.pop / BALANCE.finance.staffScalePop, BALANCE.finance.staffScaleExp)) *
    wageIndex;
  // 도시 규모에 따라 늘어나는 행정·복지 필수 지출
  const admin = inc.tax * BALANCE.finance.adminRate * (1 + (wageIndex - 1) * 0.6);
  const annualIncome = inc.total * 12;
  const credit = creditOf(r.debt, annualIncome);
  const interest = (r.debt * credit.rate) / 100 / 12;
  let policy = 0;
  for (const m of r.modifiers) policy += m.monthlyCost ?? 0;
  policy *= BALANCE.finance.policyCoef * policyCostScale(inc.total);
  return { upkeep, staff, admin, interest, policy, total: upkeep + staff + admin + interest + policy };
}

export function unitCostOf(r: RegionState): number {
  const map: Record<string, number> = {
    seoul: 1.3, busan: 1.1, incheon: 1.1, sejong: 0.95, ulleung: 1.6, gyeonggi: 1.15,
    gangwon: 0.9, chungbuk: 0.9, chungnam: 0.95, jeonbuk: 0.88, jeonnam: 0.92,
    gyeongbuk: 0.95, gyeongnam: 1.0, jeju: 1.05,
  };
  return map[r.defId] ?? 1;
}

/** 매월 지수 갱신 (기획서 8.3) */
export function updateIndices(game: GameState, r: RegionState) {
  const w = game.world.indices;
  const corr = game.parties.find((p) => p.id === r.mayor.partyId)?.corruption ?? 20;
  const pen = corruptionPenalty(corr);
  const infra = infraScore(r);
  const hc = humanCapital(r);
  const ue = unemployment(r);
  const pi = prices(r, w);

  // ① 경제
  const eTarget =
    r.base.economy +
    0.35 * effectDelta(r, 'economy') +
    0.3 * (infra - r.base.infra) +
    0.18 * (w.economy - 100) +
    0.15 * (hc - r.base.humanCapital) -
    0.25 * (r.chaos - r.base.chaos);
  r.economy += BALANCE.converge.economy * (clamp(eTarget, 45, 165) - r.economy);

  // ② 치안
  const sTarget =
    r.base.safety +
    0.6 * effectDelta(r, 'safety') +
    0.1 * (r.economy - r.base.economy) -
    0.3 * (r.chaos - r.base.chaos) -
    0.5 * Math.max(0, ue - 4);
  r.unemployment = ue;
  r.prices = pi;
  r.safety += BALANCE.converge.safety * (clamp(sTarget, 0, 100) - r.safety);

  // ③ 환경
  const vTarget =
    r.base.env +
    0.8 * effectDelta(r, 'env') +
    (r.defId === 'jeju' ? 0.5 : 0) * 0;
  r.env += BALANCE.converge.env * (clamp(vTarget, 0, 100) - r.env);

  // ④ 관광
  const tTarget =
    r.base.tourism +
    0.6 * effectDelta(r, 'tourism') +
    0.2 * (r.env - r.base.env) +
    0.15 * (r.safety - r.base.safety) +
    0.15 * (w.tourist - 100);
  r.tourism += BALANCE.converge.tourism * (clamp(tTarget, 0, 150) - r.tourism);

  // ⑤ 혼란
  const uTarget =
    r.base.chaos +
    0.35 * corr +
    0.25 * (100 - r.safety) * 0.2 +
    0.2 * Math.max(0, ue - 4) * 8 +
    0.2 * Math.max(0, pi - 3) * 6 +
    pen.chaos -
    0.3 * (r.happiness - 50) -
    0.15 * effectDelta(r, 'chaos') * 0.5;
  r.chaos += BALANCE.converge.chaos * (clamp(uTarget, 0, 100) - r.chaos);

  // ⑥ 행복
  const hg = housingIndex(r);
  const fTarget =
    r.base.happiness +
    0.6 * effectDelta(r, 'happiness') +
    0.25 * (100 - r.chaos) * 0.2 +
    0.12 * (r.safety - r.base.safety) +
    0.12 * (r.env - r.base.env) +
    0.08 * (r.tourism - r.base.tourism) +
    0.1 * (r.economy - r.base.economy) +
    0.1 * (hg - 50) * 0.3 +
    0.08 * (r.welfare - 50) * 0.3;
  r.happiness += BALANCE.converge.happiness * (clamp(fTarget, 0, 100) - r.happiness);

  // 문화/복지 보정
  r.culture = clamp(r.culture, 0, 100);
  r.welfare = clamp(r.welfare, 0, 100);

  // 인적자본 캐시
  r.humanCapital = hc;
  r.economy = clamp(r.economy, 45, 165);
  r.safety = clamp(r.safety, 0, 100);
  r.env = clamp(r.env, 0, 100);
  r.tourism = clamp(r.tourism, 0, 150);
  r.chaos = clamp(r.chaos, 0, 100);
  r.happiness = clamp(r.happiness, 0, 100);
}

/** 인구 갱신 (기획서 8.3①) */
export function updatePopulation(game: GameState, r: RegionState) {
  const a = attraction(r);
  const totalPop = game.regions.reduce((s, x) => s + x.pop, 0);
  const aNat = game.regions.reduce((s, x) => s + attraction(x) * x.pop, 0) / Math.max(1, totalPop);
  const trend = popTrendOf(r);
  let pct = trend + BALANCE.pop.magnetCoef * (a - aNat);
  pct = clamp(pct, BALANCE.pop.clampMin, BALANCE.pop.clampMax);
  if (r.pop > r.housing) pct = Math.min(pct, -0.02);
  else if (r.pop > r.housing * 0.98) pct *= 0.5;
  const next = r.pop * (1 + pct / 100);
  r.pop = clamp(next, 0.05, 3000);
  r.popHistory.push(Number(r.pop.toFixed(2)));
  if (r.popHistory.length > 120) r.popHistory.shift();
}

export function popTrendOf(r: RegionState): number {
  const map: Record<string, number> = {
    seoul: -0.03, busan: -0.08, incheon: 0.02, sejong: 0.12, ulleung: -0.12, gyeonggi: 0.08,
    gangwon: -0.09, chungbuk: 0.02, chungnam: 0.01, jeonbuk: -0.07, jeonnam: -0.08,
    gyeongbuk: -0.07, gyeongnam: -0.04, jeju: 0.04,
  };
  return map[r.defId] ?? 0;
}

/** 도시 간 인구 이동 (기획서 9.5) */
export function migratePopulation(game: GameState) {
  const flows: { from: string; to: string; amount: number }[] = [];
  for (const e of REGION_EDGES) {
    const a = game.regions.find((x) => x.id === e.a);
    const b = game.regions.find((x) => x.id === e.b);
    if (!a || !b) continue;
    const aa = attraction(a);
    const ab = attraction(b);
    const diff = ab - aa;
    const base = 0.0004 * Math.min(a.pop, b.pop);
    const amount = clamp((base * diff) / 8 / (e.distance + 1), -base * 0.5, base * 0.5);
    if (Math.abs(amount) < 0.0001) continue;
    flows.push({ from: a.id, to: b.id, amount });
  }
  for (const f of flows) {
    const from = game.regions.find((x) => x.id === f.from)!;
    const to = game.regions.find((x) => x.id === f.to)!;
    const move = Math.min(f.amount, from.pop * 0.002);
    if (move <= 0) continue;
    from.pop -= move;
    to.pop += move;
  }
}
