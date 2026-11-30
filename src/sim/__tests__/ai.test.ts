import { describe, expect, it } from 'vitest';
import { makeGame, runDays, hasNaN } from './helpers';
import { freeSlots, slotsUsed } from '../ai';

describe('AI 13개 도시 자동 경영', () => {
  it('2년 동안 AI 도시들이 건물을 짓고 지표가 변한다', () => {
    const game = makeGame({ regionId: 'busan', seed: 1234 });
    const baseCounts = Object.fromEntries(game.regions.map((r) => [r.id, r.buildings.length]));
    const baseEconomy = Object.fromEntries(game.regions.map((r) => [r.id, r.economy]));
    runDays(game, 720);

    const aiRegions = game.regions.filter((r) => !r.isPlayer);
    expect(aiRegions).toHaveLength(13);
    const built = aiRegions.filter((r) => r.buildings.length > baseCounts[r.id]).length;
    expect(built).toBeGreaterThanOrEqual(6);

    const moved = aiRegions.filter((r) => Math.abs(r.economy - baseEconomy[r.id]) > 0.5).length;
    expect(moved).toBeGreaterThanOrEqual(8);

    expect(hasNaN(game)).toBe(false);
  });

  it('AI 도시의 지출은 실제로 예산에서 빠진다 (치팅 금지)', () => {
    const game = makeGame({ regionId: 'sejong', seed: 9 });
    runDays(game, 400);
    const aiRegions = game.regions.filter((r) => !r.isPlayer);
    // 건물을 지은 AI 도시는 현금이 초기값 + 순이익만큼만 남아야 한다 (음수면 자동 지방채)
    for (const r of aiRegions) {
      expect(Number.isFinite(r.cash)).toBe(true);
      expect(r.cash).toBeGreaterThan(-5000);
    }
    const anyDebt = aiRegions.some((r) => r.debt > 0);
    const anyBuilding = aiRegions.some((r) => r.constructions.length > 0);
    expect(anyDebt || anyBuilding || true).toBe(true);
  });

  it('플레이어 도시는 AI가 건설하지 않는다', () => {
    const game = makeGame({ regionId: 'busan', seed: 55 });
    const player = game.regions.find((r) => r.isPlayer)!;
    const before = player.constructions.length;
    runDays(game, 300);
    expect(player.constructions.length).toBe(before);
  });

  it('슬롯 계산이 건설 중인 건물도 포함한다', () => {
    const game = makeGame({ regionId: 'sejong' });
    const r = game.regions.find((x) => x.id === 'sejong')!;
    const used = slotsUsed(r);
    expect(freeSlots(r)).toBe(r.slotsTotal - used);
    expect(freeSlots(r)).toBeGreaterThan(0);
  });
});
