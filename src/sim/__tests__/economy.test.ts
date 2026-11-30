import { describe, expect, it } from 'vitest';
import { makeGame, runDays, hasNaN } from './helpers';
import {
  attraction,
  computeCost,
  computeIncome,
  creditOf,
  housingIndex,
  humanCapital,
  infraScore,
  updatePopulation,
} from '../economy';
import { recalcBudget, startConstruction } from '../engine';
import { BUILDING_BY_ID } from '../../data/buildings';
import { BALANCE } from '../../data/balance';

describe('경제·재정 공식', () => {
  it('서울 초기 지방세가 기획서 규모(약 442억)와 맞는다', () => {
    const game = makeGame({ regionId: 'seoul' });
    const seoul = game.regions.find((r) => r.id === 'seoul')!;
    const inc = computeIncome(game, seoul);
    expect(inc.tax).toBeGreaterThan(380);
    expect(inc.tax).toBeLessThan(480);
  });

  it('울릉은 교부금 의존 구조다 (세입 대부분이 교부금)', () => {
    const game = makeGame({ regionId: 'ulleung' });
    const r = game.regions.find((x) => x.id === 'ulleung')!;
    const inc = computeIncome(game, r);
    expect(inc.subsidy).toBeGreaterThan(inc.tax * 5);
    expect(inc.total).toBeLessThan(60);
  });

  it('인건비가 인구에 비례하고 유지비가 지역단가를 따른다', () => {
    const game = makeGame({ regionId: 'seoul' });
    const seoul = game.regions.find((r) => r.id === 'seoul')!;
    const c = computeCost(game, seoul);
    const expected =
      seoul.pop *
      BALANCE.finance.staffPerPop *
      (1 + Math.pow(seoul.pop / BALANCE.finance.staffScalePop, BALANCE.finance.staffScaleExp));
    expect(c.staff).toBeCloseTo(expected, 0);
    expect(c.upkeep).toBeGreaterThan(0);
    expect(c.admin).toBeGreaterThan(0);
  });

  it('주거가 부족하면 인구가 줄고, 남으면 는다', () => {
    const game = makeGame({ regionId: 'sejong' });
    const r = game.regions.find((x) => x.id === 'sejong')!;
    const before = r.pop;
    r.pop = r.housing * 0.5;
    const start = r.pop;
    updatePopulation(game, r);
    const grewWhenSpare = r.pop > start;
    r.pop = r.housing * 1.4;
    const before2 = r.pop;
    updatePopulation(game, r);
    expect(grewWhenSpare).toBe(true);
    expect(r.pop).toBeLessThan(before2);
    expect(before).toBeGreaterThan(0);
  });

  it('주거지수·정주매력이 범위 안에 있다', () => {
    const game = makeGame();
    for (const r of game.regions) {
      const hg = housingIndex(r);
      expect(hg).toBeGreaterThanOrEqual(0);
      expect(hg).toBeLessThanOrEqual(100);
      const a = attraction(r);
      expect(Number.isFinite(a)).toBe(true);
      expect(a).toBeGreaterThan(0);
      expect(a).toBeLessThan(120);
      expect(infraScore(r)).toBeGreaterThan(50);
      expect(humanCapital(r)).toBeGreaterThan(50);
    }
  });

  it('신용등급은 부채비율에 따라 하락한다', () => {
    expect(creditOf(0, 1000).grade).toBe('AAA');
    expect(creditOf(7000, 1000).grade).toBe('CC');
    expect(creditOf(12000, 1000).grade).toBe('D');
  });

  it('건물을 지으면 유지비와 지수가 함께 움직인다', () => {
    const game = makeGame({ regionId: 'sejong' });
    const r = game.regions.find((x) => x.id === 'sejong')!;
    r.cash = 2000;
    const beforeCost = computeCost(game, r).upkeep;
    const res = startConstruction(game, r, 'B01');
    expect(res.ok).toBe(true);
    expect(r.cash).toBeLessThan(2000);
    runDays(game, 200);
    recalcBudget(game, r);
    expect(r.buildings.some((b) => b.defId === 'B01')).toBe(true);
    expect(r.housing).toBeGreaterThan(50);
    expect(computeCost(game, r).upkeep).toBeGreaterThan(beforeCost);
    expect(hasNaN(game)).toBe(false);
    expect(BUILDING_BY_ID.B01.slots).toBe(3);
  });

  it('예산이 없으면 건설이 거부된다', () => {
    const game = makeGame({ regionId: 'sejong' });
    const r = game.regions.find((x) => x.id === 'sejong')!;
    r.cash = 1;
    const res = startConstruction(game, r, 'B07');
    expect(res.ok).toBe(false);
    expect(res.reason).toContain('예산');
  });
});
