import type { GameState } from './types';
import { BALANCE, DIFFICULTY } from '../data/balance';
import { clamp } from './rng';

export interface CorruptionTier {
  level: number;
  name: string;
  tax: number;
  build: number;
  chaos: number;
  support: number;
  color: string;
  note: string;
}

export function corruptionTier(c: number): CorruptionTier {
  if (c < 20) return { level: 1, name: '청렴', tax: 0.02, build: -0.05, chaos: -2, support: 0.3, color: 'text-emerald-400', note: '언론 우호 · 기업 이탈 위험 0' };
  if (c < 40) return { level: 2, name: '양호', tax: 0, build: 0, chaos: 0, support: 0, color: 'text-sky-300', note: '특이 페널티 없음' };
  if (c < 60) return { level: 3, name: '주의', tax: -0.03, build: 0.05, chaos: 3, support: -0.3, color: 'text-amber-300', note: '감사 리스크 2%/월' };
  if (c < 80) return { level: 4, name: '심각', tax: -0.08, build: 0.12, chaos: 8, support: -1.0, color: 'text-orange-400', note: '언론 공세 · 투자 -10%' };
  return { level: 5, name: '극심', tax: -0.15, build: 0.25, chaos: 15, support: -2.5, color: 'text-red-400', note: '부정선거 개방 · 특검 8%/월' };
}

/** 부정선거 base 확률 (기획서 13.5.2) */
export function fraudBaseRate(corruption: number): number {
  if (corruption < 80) return 0;
  for (const band of BALANCE.corruption.rigBase) {
    if (corruption >= band.min && corruption <= band.max) return band.p;
  }
  return 0.015;
}

/**
 * 부정선거 확률 = base(최고부패당) × (1 + 혼란/100) × 난이도계수 × (예상 2위 이하 1.5배)
 */
export function fraudChance(game: GameState): { chance: number; partyId: string | null; corruption: number } {
  const sorted = [...game.parties].sort((a, b) => b.corruption - a.corruption);
  const top = sorted[0];
  if (!top || top.corruption < 80) return { chance: 0, partyId: null, corruption: top?.corruption ?? 0 };
  const region = game.regions.find((r) => r.id === game.player.regionId);
  const chaos = region?.chaos ?? 25;
  const diff = DIFFICULTY[game.difficulty].fraud;
  const playerParty = game.parties.find((p) => p.id === game.player.partyId);
  const playerIsTop = top.id === game.player.partyId;
  const expectedSecond = !playerIsTop && playerParty ? playerParty.support < Math.max(...sorted.map((p) => p.support)) : false;
  const chance = fraudBaseRate(top.corruption) * (1 + chaos / 100) * diff * (expectedSecond ? 1.5 : 1);
  return { chance: clamp(chance, 0, 1), partyId: top.id, corruption: top.corruption };
}

export function scandalChance(corruption: number, chaos: number): number {
  return BALANCE.corruption.scandalBase + corruption / BALANCE.corruption.scandalDiv + chaos / BALANCE.corruption.scandalChaosDiv;
}

/** 특검/감사 발각 확률 (부정선거 후) */
export function exposureChance(corruption: number, chaos: number): number {
  return clamp((corruption * 0.006 * (1 + chaos / 150)), 0, 1);
}

/** 대통령 행보 → 각 당 부패도 (기획서 13.3) */
export function applyPresidentCorruption(
  game: GameState,
  ruling: number,
  opposition: number,
) {
  for (const p of game.parties) {
    const isRuling = p.isRuling;
    const isMinor = p.id === 'green' || p.id === 'indep' || p.id === 'custom';
    const delta = isRuling ? ruling : isMinor ? Math.round(opposition * 0.5) : opposition;
    p.corruption = clamp(p.corruption + delta, 0, 100);
  }
}
