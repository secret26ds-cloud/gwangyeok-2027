import type { GameState, RegionState } from './types';
import { BUILDING_BY_ID } from '../data/buildings';
import { REGION_BY_ID } from '../data/regions';
import { DIFFICULTY, INFRA_LABEL } from '../data/balance';
import { computeCost, unitCostOf } from './economy';
import { Rng } from './rng';

const NEED_BUILDINGS: Record<string, string[]> = {
  housing: ['B01', 'B04', 'B03', 'B02', 'B07'],
  safety: ['D02', 'D01', 'D04', 'D03'],
  jobs: ['A03', 'A02', 'A07', 'A04'],
  env: ['F06', 'F07', 'F08', 'F05'],
  tourism: ['F02', 'F01', 'F03', 'F04', 'F10'],
  industry: ['A03', 'A02', 'A04', 'A05', 'A07'],
  welfare: ['E01', 'E02', 'E04', 'E09', 'E11'],
};

const PARTY_WEIGHT: Record<string, Record<string, number>> = {
  minsa: { housing: 1.5, welfare: 1.3, jobs: 1.1, tourism: 0.9, env: 1.0, safety: 0.9, industry: 0.8 },
  yusu: { industry: 1.5, safety: 1.2, jobs: 1.2, housing: 0.9, welfare: 0.8, env: 0.7, tourism: 0.9 },
  youth: { housing: 1.5, welfare: 1.1, tourism: 1.0, jobs: 1.0, env: 1.0, safety: 0.9, industry: 1.0 },
  green: { env: 1.8, tourism: 1.4, housing: 1.0, welfare: 1.0, jobs: 0.7, safety: 0.8, industry: 0.6 },
  indep: { housing: 1.1, jobs: 1.1, safety: 1.1, tourism: 1.1, env: 1.0, welfare: 1.0, industry: 1.1 },
  custom: { housing: 1.1, jobs: 1.1, safety: 1.0, tourism: 1.0, env: 1.0, welfare: 1.0, industry: 1.1 },
};

export function slotsUsed(r: RegionState): number {
  let used = 0;
  for (const b of r.buildings) used += BUILDING_BY_ID[b.defId]?.slots ?? 1;
  // 신규 건설만 부지를 소모한다. 업그레이드는 기존 부지를 그대로 쓰므로 세지 않는다.
  for (const c of r.constructions) {
    if (c.kind === 'upgrade') continue;
    used += BUILDING_BY_ID[c.defId]?.slots ?? 1;
  }
  return used;
}

/** 권역의 최대 부지 슬롯 (기본 건물 점유분 + 정의된 여유 슬롯) */
export function slotsTotalOf(r: RegionState): number {
  const def = REGION_BY_ID[r.defId];
  if (!def) return r.slotsTotal;
  const base = def.baseBuildings.reduce((s, id) => s + (BUILDING_BY_ID[id]?.slots ?? 1), 0);
  return base + def.freeSlots;
}

export function freeSlots(r: RegionState): number {
  return Math.max(0, slotsTotalOf(r) - slotsUsed(r));
}

export function buildCost(game: GameState, r: RegionState, defId: string): number {
  const def = BUILDING_BY_ID[defId];
  if (!def) return Infinity;
  const party = game.parties.find((p) => p.id === r.mayor.partyId);
  const corr = party?.corruption ?? 20;
  let mult = unitCostOf(r);
  if (r.modifiers.some((m) => m.id === 'bg-bureaucrat')) mult *= 0.92;
  if (corr >= 80) mult *= 1.25;
  else if (corr >= 60) mult *= 1.12;
  else if (corr >= 40) mult *= 1.05;
  else if (corr < 20) mult *= 0.95;
  if (r.defId === 'jeonbuk') mult *= 0.9;
  if (r.modifiers.some((m) => m.id === 'P13')) mult *= 0.9;
  if (r.modifiers.some((m) => m.id === 'P24')) mult *= 0.88;
  return Math.round(def.cost * mult);
}

export function canBuild(game: GameState, r: RegionState, defId: string): { ok: boolean; reason?: string } {
  const def = BUILDING_BY_ID[defId];
  if (!def) return { ok: false, reason: '알 수 없는 건물' };
  if (r.constructions.length >= 3) return { ok: false, reason: '동시 착공 3건 한도' };
  if (freeSlots(r) < def.slots) return { ok: false, reason: `슬롯 부족 (${def.slots}칸 필요)` };
  if (def.req) {
    for (const [k, v] of Object.entries(def.req)) {
      const need = v ?? 0;
      if (k === 'tourism') {
        if (r.tourism < need) return { ok: false, reason: `관광 ${need} 필요 · 현재 ${Math.round(r.tourism)}` };
        continue;
      }
      if (k === 'env') {
        if (r.env < need) return { ok: false, reason: `환경 ${need} 필요 · 현재 ${Math.round(r.env)}` };
        continue;
      }
      if (k === 'culture') {
        if (r.culture < need * 20) return { ok: false, reason: `문화 ${need}등급 필요` };
        continue;
      }
      const grade = r.infra[k as keyof typeof r.infra];
      if (grade < need) return { ok: false, reason: `${INFRA_LABEL[k as keyof typeof INFRA_LABEL] ?? k} ${need} 필요 · 현재 ${grade}` };
    }
  }
  const cost = buildCost(game, r, defId);
  if (r.cash < cost) return { ok: false, reason: `예산 부족 (${cost}억 필요)` };
  return { ok: true };
}

/** AI 주간 의사결정 (기획서 9.2) */
export function aiWeekly(game: GameState, r: RegionState, rng: Rng): string | null {
  if (r.isPlayer) return null;
  const eff = DIFFICULTY[game.difficulty].ai;
  const costs = computeCost(game, r);

  const housingDeficit = r.pop > r.housing ? ((r.pop - r.housing) / Math.max(0.5, r.housing)) * 100 : 0;
  const needs: Record<string, number> = {
    housing: housingDeficit * 1.2 + (r.pop > r.housing * 0.97 ? 12 : 0),
    safety: Math.max(0, 55 - r.safety) * 2.0,
    jobs: Math.max(0, r.unemployment - 4.5) * 12,
    env: Math.max(0, 60 - r.env) * 1.5,
    tourism: 0,
    industry: 0,
    welfare: Math.max(0, 55 - r.happiness) * 1.0,
  };

  const def = game.regions.find((x) => x.id === r.id);
  void def;
  const regionDef = r.defId;
  const tags = TAG_MAP[regionDef] ?? [];
  if (tags.includes('관광')) needs.tourism = Math.max(0, 75 - r.tourism) * 1.2;
  if (tags.includes('제조')) needs.industry = Math.max(0, 105 - r.economy) * 1.5;
  if (tags.includes('항만') || tags.includes('도서')) needs.industry += Math.max(0, 100 - r.economy) * 0.8;

  const weights = PARTY_WEIGHT[r.mayor.partyId] ?? PARTY_WEIGHT.indep;
  for (const k of Object.keys(needs)) needs[k] *= weights[k] ?? 1;

  const ranked = Object.entries(needs).sort((a, b) => b[1] - a[1]);
  const reserve = costs.total * 3;

  for (const [need, score] of ranked) {
    if (score < 5) break;
    const candidates = NEED_BUILDINGS[need] ?? [];
    let best: { id: string; value: number } | null = null;
    for (const id of candidates) {
      const bd = BUILDING_BY_ID[id];
      if (!bd) continue;
      const check = canBuild(game, r, id);
      if (!check.ok) continue;
      const cost = buildCost(game, r, id);
      const impact = Math.abs((bd.effect[need === 'jobs' ? 'jobs' : (need as keyof typeof bd.effect)] as number) ?? 1);
      const value = ((impact + 1) / Math.max(20, cost)) * (0.8 + rng.next() * 0.4) * eff;
      if (!best || value > best.value) best = { id, value };
    }
    if (best) {
      if (r.cash - buildCost(game, r, best.id) < reserve) return null;
      return best.id;
    }
  }
  return null;
}

const TAG_MAP: Record<string, string[]> = {
  seoul: ['수도권', '금융중심', '초고밀도', '내륙'],
  busan: ['항만', '해양', '관광', '대도시'],
  incheon: ['수도권', '항만', '공항', '경제자유구역'],
  sejong: ['행정도시', '계획도시', '내륙', '신도시'],
  ulleung: ['도서', '해양', '관광', '안보', '초소규모'],
  gyeonggi: ['수도권', '제조', '물류', '신도시'],
  gangwon: ['산악', '관광', '청정에너지', '접경'],
  chungbuk: ['내륙', '바이오', '반도체', '교통요충'],
  chungnam: ['서해안', '제조', '석유화학', '농업'],
  jeonbuk: ['새만금', '농업', '수소', '내륙'],
  jeonnam: ['남해안', '석유화학', '철강', '관광', '다도해'],
  gyeongbuk: ['내륙', '철강', '전자', '문화유산', '원전'],
  gyeongnam: ['남해안', '조선', '기계', '방산', '항만'],
  jeju: ['도서', '관광', '1차산업', '환경보전', '해양에너지'],
};
