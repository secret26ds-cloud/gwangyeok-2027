import { describe, expect, it } from 'vitest';
import { makeGame, runDays, hasNaN } from './helpers';

/**
 * 4년(1,440일) 무개입 시뮬레이션 밸런스 점검.
 * 기획서 18.4의 목표 범위를 참고하되, 1차 구현 수준의 회귀 방지선을 둔다.
 */
describe('장기 밸런스 시뮬레이션', () => {
  it('4년을 돌려도 수치가 폭주하지 않고 게임이 유지된다', () => {
    const game = makeGame({ regionId: 'busan', seed: 2027, difficulty: 'normal' });
    const player = game.regions.find((r) => r.id === 'busan')!;
    const startPop = player.pop;

    runDays(game, 1440);

    expect(hasNaN(game)).toBe(false);

    for (const r of game.regions) {
      expect(r.economy).toBeGreaterThanOrEqual(45);
      expect(r.economy).toBeLessThanOrEqual(165);
      expect(r.chaos).toBeGreaterThanOrEqual(0);
      expect(r.chaos).toBeLessThanOrEqual(100);
      expect(r.happiness).toBeGreaterThanOrEqual(0);
      expect(r.happiness).toBeLessThanOrEqual(100);
      expect(r.env).toBeGreaterThanOrEqual(0);
      expect(r.env).toBeLessThanOrEqual(100);
      expect(r.pop).toBeGreaterThan(0);
      expect(r.pop).toBeLessThan(3000);
    }

    // 인구는 급격히 붕괴하거나 폭증하지 않는다 (±15%/4년)
    expect(player.pop).toBeGreaterThan(startPop * 0.85);
    expect(player.pop).toBeLessThan(startPop * 1.15);

    // 월간 리포트가 쌓인다
    expect(game.monthly.length).toBeGreaterThan(30);
  });

  it('무행동 4년 뒤 부패도가 즉사 구간에 들어가지 않는다', () => {
    const game = makeGame({ regionId: 'sejong', seed: 31, difficulty: 'normal' });
    runDays(game, 1440);
    const party = game.parties.find((p) => p.id === game.player.partyId)!;
    expect(party.corruption).toBeLessThan(80);
  });

  it('플레이어 도시 재정이 유지되거나 완만히 변한다', () => {
    const game = makeGame({ regionId: 'busan', seed: 77 });
    const player = game.regions.find((r) => r.id === 'busan')!;
    const startCash = player.cash;
    runDays(game, 720);
    expect(player.cash).toBeGreaterThan(-2000);
    expect(Number.isFinite(player.cash)).toBe(true);
    expect(startCash).toBeGreaterThan(0);
  });

  it('무행동 4년 재정이 무한 흑자로 폭주하지 않는다 (긴장감 유지)', () => {
    for (const rid of ['seoul', 'gyeonggi', 'busan', 'jeonnam']) {
      const game = makeGame({ regionId: rid, seed: 2027 });
      const r = game.regions.find((x) => x.id === rid)!;
      const startCash = r.cash;
      runDays(game, 1440);
      // 손 놓고 있어도 현금이 수천억씩 쌓이지 않는다
      expect(r.cash).toBeLessThan(startCash + 2000);
      // 적자면 지방채로 버티는 구조
      if (r.cash < startCash) expect(r.debt).toBeGreaterThanOrEqual(0);
      const margin = (r.monthlyIncome - r.monthlyCost) / Math.max(1, r.monthlyIncome);
      expect(Math.abs(margin)).toBeLessThan(0.35);
    }
  });

  it('10년을 돌려도 예외 없이 진행된다 (야인 루프 포함)', () => {
    const game = makeGame({ regionId: 'jeju', seed: 4242, difficulty: 'hard' });
    runDays(game, 3600);
    expect(hasNaN(game)).toBe(false);
    expect(game.electionHistory.length).toBeGreaterThanOrEqual(3);
    expect(game.regions).toHaveLength(14);
    // 10년 뒤에도 재정이 발산하지 않는다
    for (const r of game.regions) {
      expect(Math.abs(r.cash)).toBeLessThan(20000);
      expect(r.debt).toBeGreaterThanOrEqual(0);
      expect(r.debt).toBeLessThan(40000);
    }
  });
});
