import { describe, expect, it } from 'vitest';
import { makeGame, runDays } from './helpers';
import { computeCost, computeIncome, taxBaseFactor } from '../economy';
import { firePolicy, startConstruction } from '../engine';
import { REGION_DEFS } from '../../data/regions';

/**
 * v1.1.1 재정 밸런스 검증 — "선택과 집중 + 적당한 긴장감".
 * 기본 상태는 소폭 흑자, 행동(정책 여러 장·과잉 건설·국제 쇼크)이 겹치면 적자.
 */

const ALL = REGION_DEFS.map((r) => r.id);
const FOUR = ['seoul', 'busan', 'gyeonggi', 'ulleung'];

function net(game: ReturnType<typeof makeGame>, rid: string) {
  const r = game.regions.find((x) => x.id === rid)!;
  const inc = computeIncome(game, r);
  const cost = computeCost(game, r);
  return inc.total - cost.total;
}

describe('v1.1.1 재정 밸런스', () => {
  it('무행동 첫 달은 14개 권역 모두 소폭 흑자(+5~40억)다', () => {
    for (const rid of ALL) {
      const game = makeGame({ regionId: rid });
      const n = net(game, rid);
      expect(n, `${rid} 첫 달 순수지`).toBeGreaterThanOrEqual(5);
      expect(n, `${rid} 첫 달 순수지`).toBeLessThanOrEqual(40);
    }
  });

  it('시드가 달라도 서울·부산·경기·울릉은 흑자로 시작한다', () => {
    for (const seed of [1, 99, 777, 31337]) {
      for (const rid of FOUR) {
        const game = makeGame({ regionId: rid, seed });
        expect(net(game, rid), `${rid} seed ${seed}`).toBeGreaterThan(5);
      }
    }
  });

  it('경제지수 상한으로 장기 세수 폭주를 막는다', () => {
    const game = makeGame({ regionId: 'seoul', seed: 42 });
    const r = game.regions.find((x) => x.id === 'seoul')!;
    expect(taxBaseFactor(r)).toBeCloseTo(r.economy / 100, 5);
    r.economy = 137;
    const capped = taxBaseFactor(r);
    expect(capped).toBeLessThan(1.37);
    expect(capped).toBeGreaterThan(1.25);
    r.economy = 125;
    expect(taxBaseFactor(r)).toBeCloseTo(1.25, 5);
  });

  it('무행동 4년(서울·부산·경기·울릉)도 완만한 흑자~보합을 유지한다', () => {
    for (const rid of FOUR) {
      const game = makeGame({ regionId: rid, seed: 2027 });
      const r = game.regions.find((x) => x.id === rid)!;
      const startCash = r.cash;
      runDays(game, 1440);
      const nets: number[] = [];
      const n = r.monthlyIncome - r.monthlyCost;
      // 4년차 월수지가 만성 적자로 뒤집히지 않고, 장기 흑자 폭주도 없다
      expect(n, `${rid} 4년차 순수지`).toBeGreaterThanOrEqual(0);
      expect(n, `${rid} 4년차 순수지`).toBeLessThan(80);
      nets.push(n);
      // 현금이 무한정 쌓이지도 않는다 (긴장감 유지)
      expect(r.cash, `${rid} 현금`).toBeLessThan(startCash + 1500);
      expect(r.debt, `${rid} 부채`).toBeLessThan(3000);
      expect(nets.length).toBe(1);
    }
  });

  it('적정 개발(수익형 건물 6채)을 해도 월수지가 유지된다', () => {
    for (const rid of ['seoul', 'busan', 'gyeonggi']) {
      const game = makeGame({ regionId: rid, seed: 2027 });
      const r = game.regions.find((x) => x.id === rid)!;
      r.cash = 1200;
      const picks: Record<string, string[]> = {
        seoul: ['A05', 'A01', 'B01', 'C02', 'F02', 'A07'],
        busan: ['C05', 'F02', 'A07', 'B01', 'A03', 'E02'],
        gyeonggi: ['A03', 'A07', 'B01', 'B01', 'E04', 'A05'],
      };
      let i = 0;
      for (let m = 0; m < 48; m++) {
        if (i < picks[rid].length && startConstruction(game, r, picks[rid][i]).ok) i++;
        runDays(game, 30);
      }
      expect(i, `${rid} 착공 수`).toBeGreaterThanOrEqual(1);
      const inc = computeIncome(game, r);
      const cost = computeCost(game, r);
      expect(inc.total - cost.total, `${rid} 개발 후 순수지`).toBeGreaterThanOrEqual(0);
    }
  }, 20000);

  it('비싼 정책 1장은 감당되지만 3장을 동시에 돌리면 적자가 된다', () => {
    const cheap = makeGame({ regionId: 'seoul', seed: 2027 });
    cheap.player.politicalCapital = 80;
    expect(firePolicy(cheap, 'P07').ok).toBe(true);
    runDays(cheap, 30);
    expect(cheap.regions.find((r) => r.id === 'seoul')!.monthlyIncome - cheap.regions.find((r) => r.id === 'seoul')!.monthlyCost).toBeGreaterThan(-10);

    const heavy = makeGame({ regionId: 'seoul', seed: 2027 });
    heavy.player.politicalCapital = 80;
    expect(firePolicy(heavy, 'P07').ok).toBe(true);
    expect(firePolicy(heavy, 'P10').ok).toBe(true);
    expect(firePolicy(heavy, 'P18').ok).toBe(true);
    runDays(heavy, 30);
    const r = heavy.regions.find((x) => x.id === 'seoul')!;
    expect(r.monthlyIncome - r.monthlyCost).toBeLessThan(0);
  }, 20000);

  it('국제 쇼크(경기 78·유가 145)가 정책과 겹치면 일시 적자가 난다', () => {
    for (const rid of ['seoul', 'gyeonggi']) {
      const game = makeGame({ regionId: rid, seed: 2027 });
      game.world.indices.economy = 78;
      game.world.indices.oil = 145;
      game.player.politicalCapital = 80;
      firePolicy(game, 'P07');
      runDays(game, 60);
      const r = game.regions.find((x) => x.id === rid)!;
      expect(r.monthlyIncome - r.monthlyCost, `${rid} 쇼크 순수지`).toBeLessThan(0);
    }
  }, 20000);

  it('건설을 몰아치면 현금이 말라 지방채가 쌓인다', () => {
    const game = makeGame({ regionId: 'busan', seed: 2027 });
    const r = game.regions.find((x) => x.id === 'busan')!;
    const picks = ['B01', 'A03', 'A05', 'B02', 'E02', 'A01', 'C02', 'F02', 'E03', 'B04'];
    for (let m = 0; m < 72; m++) {
      for (const id of picks) startConstruction(game, r, id);
      runDays(game, 30);
    }
    expect(r.buildings.length).toBeGreaterThan(14);
    // 착공비를 쏟아부으면 현금이 바닥나고 부채로 메운다
    expect(r.cash).toBeLessThan(400);
    expect(r.debt).toBeGreaterThan(0);
  }, 20000);

  it('평시 운영 10년 시뮬레이션에서도 재정이 발산하지 않는다', () => {
    const game = makeGame({ regionId: 'busan', seed: 4242 });
    runDays(game, 3600);
    const r = game.regions.find((x) => x.id === 'busan')!;
    expect(Number.isFinite(r.cash)).toBe(true);
    expect(Math.abs(r.cash)).toBeLessThan(20000);
    expect(r.debt).toBeLessThan(40000);
  }, 20000);
});
