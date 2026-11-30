import { describe, expect, it } from 'vitest';
import { makeGame, runDays } from './helpers';
import { computeCost, computeIncome, tourismSeason } from '../economy';
import { startConstruction } from '../engine';
import { BUILDING_BY_ID } from '../../data/buildings';

describe('재정 밸런스', () => {
  it('초기 재정은 흑자/적자 경계에 있고 지출 항목이 실제로 잡힌다', () => {
    for (const rid of ['seoul', 'busan', 'gyeonggi', 'jeonnam']) {
      const game = makeGame({ regionId: rid });
      const r = game.regions.find((x) => x.id === rid)!;
      const inc = computeIncome(game, r);
      const cost = computeCost(game, r);
      expect(cost.upkeep).toBeGreaterThan(5);
      expect(cost.staff).toBeGreaterThan(0);
      expect(cost.admin).toBeGreaterThan(0);
      const margin = (inc.total - cost.total) / inc.total;
      expect(margin).toBeGreaterThan(-0.05);
      expect(margin).toBeLessThan(0.2);
    }
  });

  it('건물을 늘리면 운영비가 크게 늘어난다', () => {
    const game = makeGame({ regionId: 'gyeonggi' });
    const r = game.regions.find((x) => x.id === 'gyeonggi')!;
    r.cash = 8000;
    const cost0 = computeCost(game, r);
    for (const id of ['B01', 'A03', 'B02']) startConstruction(game, r, id);
    runDays(game, 300);
    for (const id of ['D02', 'F02', 'E02']) startConstruction(game, r, id);
    runDays(game, 300);
    const cost1 = computeCost(game, r);
    expect(r.buildings.length).toBeGreaterThan(12);
    expect(cost1.upkeep).toBeGreaterThan(cost0.upkeep * 1.25);
    expect(cost1.total).toBeGreaterThan(cost0.total * 1.05);
  });

  it('업그레이드하면 유지비가 더 빨리 늘어난다', () => {
    const game = makeGame({ regionId: 'seoul' });
    const r = game.regions.find((x) => x.id === 'seoul')!;
    const upkeep = computeCost(game, r).upkeep;
    for (const b of r.buildings) b.level = 3;
    const upkeep3 = computeCost(game, r).upkeep;
    // 레벨 3은 효과 2.2배지만 유지비는 2.5배 (v1.1.1에서 2.9배 → 2.5배로 완화)
    expect(upkeep3).toBeGreaterThanOrEqual(upkeep * 2.45);
    expect(upkeep3).toBeLessThan(upkeep * 2.6);
    expect(BUILDING_BY_ID.B01).toBeTruthy();
  });

  it('무행동 4년 뒤에도 현금이 폭주하지 않는다', () => {
    for (const rid of ['seoul', 'gyeonggi', 'busan']) {
      const game = makeGame({ regionId: rid, seed: 2027 });
      const r = game.regions.find((x) => x.id === rid)!;
      const start = r.cash;
      runDays(game, 1440);
      expect(r.cash).toBeLessThan(start + 3000);
      expect(Number.isFinite(r.cash)).toBe(true);
    }
  });

  it('마구잡이로 건설하면 운영비가 불고 현금이 마른다', () => {
    const game = makeGame({ regionId: 'seoul', seed: 2027 });
    const r = game.regions.find((x) => x.id === 'seoul')!;
    const costBefore = computeCost(game, r);
    const startCash = r.cash;
    const picks = ['B01', 'A03', 'B01', 'A07', 'D02', 'F02', 'B04', 'A03', 'E04', 'C01', 'F06', 'B02', 'E02', 'C05'];
    let next = 0;
    for (let m = 0; m < 60; m++) {
      if (next < picks.length) {
        if (startConstruction(game, r, picks[next]).ok) next += 1;
      }
      runDays(game, 30);
    }
    // 많이 지으면 월 운영비가 눈에 띄게 불고, 현금도 마른다
    const costAfter = computeCost(game, r);
    expect(costAfter.total).toBeGreaterThan(costBefore.total * 1.05);
    expect(r.cash).toBeLessThan(startCash + 800);
    expect(r.debt).toBeGreaterThanOrEqual(0);
  });

  it('세입은 세계경기·실업·혼란에 따라 출렁인다', () => {
    const game = makeGame({ regionId: 'busan' });
    const r = game.regions.find((x) => x.id === 'busan')!;
    const base = computeIncome(game, r).tax;
    game.world.indices.economy = 78;
    const bad = computeIncome(game, r).tax;
    game.world.indices.economy = 124;
    const good = computeIncome(game, r).tax;
    expect(bad).toBeLessThan(base * 0.96);
    expect(good).toBeGreaterThan(base * 1.04);

    game.world.indices.economy = 100;
    r.chaos = 70;
    expect(computeIncome(game, r).tax).toBeLessThan(base);
  });

  it('관광 수입은 성수기·비수기에 따라 달라진다', () => {
    const game = makeGame({ regionId: 'jeju' });
    const r = game.regions.find((x) => x.id === 'jeju')!;
    const hasTourism = r.buildings.some((b) => (BUILDING_BY_ID[b.defId]?.tourismIncome ?? 0) > 0);
    expect(hasTourism).toBe(true);
    game.date = { year: 2030, month: 1, day: 1 };
    const winter = computeIncome(game, r).tourism;
    game.date = { year: 2030, month: 7, day: 1 };
    const summer = computeIncome(game, r).tourism;
    expect(tourismSeason(7)).toBeGreaterThan(tourismSeason(1));
    expect(summer).toBeGreaterThan(winter * 1.4);
  });

  it('월별 세입이 매달 똑같지 않다', () => {
    const game = makeGame({ regionId: 'busan', seed: 11 });
    const r = game.regions.find((x) => x.id === 'busan')!;
    const series: number[] = [];
    for (let m = 0; m < 24; m++) {
      runDays(game, 30);
      series.push(r.monthlyIncome);
    }
    const spread = Math.max(...series) - Math.min(...series);
    expect(spread).toBeGreaterThan(series[0] * 0.03);
    expect(new Set(series.map((v) => Math.round(v))).size).toBeGreaterThan(4);
  });

  it('적자 도시는 자동 지방채를 발행하고 이자가 붙는다', () => {
    const game = makeGame({ regionId: 'busan' });
    const r = game.regions.find((x) => x.id === 'busan')!;
    r.cash = -80;
    runDays(game, 40);
    expect(r.debt).toBeGreaterThan(0);
    expect(computeCost(game, r).interest).toBeGreaterThan(0);
  });
});
