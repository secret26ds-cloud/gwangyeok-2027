import { describe, expect, it } from 'vitest';
import { makeGame, runDays } from './helpers';
import { migrateGame, demolishBuilding, startConstruction, upgradeBuilding } from '../engine';
import { buildingContribution, computeCost } from '../economy';
import { freeSlots, slotsTotalOf, slotsUsed } from '../ai';
import { BUILDING_BY_ID } from '../../data/buildings';
import type { Construction } from '../types';

describe('건물 업그레이드', () => {
  it('업그레이드하면 레벨이 Lv.2 → Lv.3 으로 오르고 효과도 커진다', () => {
    const game = makeGame({ regionId: 'sejong' });
    const r = game.regions.find((x) => x.id === 'sejong')!;
    r.cash = 9000;
    expect(startConstruction(game, r, 'F02').ok).toBe(true);
    runDays(game, 260);
    const hotel = r.buildings.find((b) => b.defId === 'F02')!;
    expect(hotel.level).toBe(1);

    const before = buildingContribution(r, hotel.defId, hotel.level, hotel.condition).tourism ?? 0;
    const upkeep1 = computeCost(game, r).upkeep;

    expect(upgradeBuilding(game, r, hotel.uid).ok).toBe(true);
    // 공사 중복 착공 금지
    const dup = upgradeBuilding(game, r, hotel.uid);
    expect(dup.ok).toBe(false);
    expect(dup.reason).toContain('업그레이드');

    runDays(game, 200);
    expect(hotel.level).toBe(2);
    const lv2 = buildingContribution(r, hotel.defId, hotel.level, hotel.condition).tourism ?? 0;
    expect(lv2).toBeGreaterThan(before * 1.4);

    expect(upgradeBuilding(game, r, hotel.uid).ok).toBe(true);
    runDays(game, 200);
    expect(hotel.level).toBe(3);
    const lv3 = buildingContribution(r, hotel.defId, hotel.level, hotel.condition).tourism ?? 0;
    expect(lv3).toBeGreaterThan(lv2);

    // 레벨이 오르면 유지비도 오른다
    expect(computeCost(game, r).upkeep).toBeGreaterThan(upkeep1);

    // 최대 레벨에서는 더 올릴 수 없다
    expect(upgradeBuilding(game, r, hotel.uid).reason).toBe('최대 레벨');
  });

  it('업그레이드 공사는 대상 건물 uid를 기억한다', () => {
    const game = makeGame({ regionId: 'busan' });
    const r = game.regions.find((x) => x.id === 'busan')!;
    r.cash = 5000;
    const b = r.buildings[0];
    upgradeBuilding(game, r, b.uid);
    const c = r.constructions.find((x) => x.kind === 'upgrade')!;
    expect(c.targetUid).toBe(b.uid);
    expect(c.uid).not.toBe(b.uid);
  });

  it('예전 세이브의 업그레이드 공사(대상 uid 없음)도 마이그레이션되어 레벨이 오른다', () => {
    const game = makeGame({ regionId: 'chungbuk' });
    const r = game.regions.find((x) => x.id === 'chungbuk')!;
    const b = r.buildings[0];
    const legacy: Construction = {
      uid: `up-${b.uid}-120`,
      defId: b.defId,
      kind: 'upgrade',
      targetLevel: 2,
      daysLeft: 5,
      totalDays: 60,
      paid: 40,
    };
    r.constructions.push(legacy);
    migrateGame(game);
    expect(legacy.targetUid).toBe(b.uid);
    runDays(game, 10);
    expect(b.level).toBe(2);
  });

  it('철거하면 진행 중이던 업그레이드도 취소되고 일부 비용이 돌아온다', () => {
    const game = makeGame({ regionId: 'jeonbuk' });
    const r = game.regions.find((x) => x.id === 'jeonbuk')!;
    r.cash = 5000;
    const b = r.buildings[0];
    upgradeBuilding(game, r, b.uid);
    const cashAfterStart = r.cash;
    const paid = r.constructions.find((c) => c.targetUid === b.uid)!.paid;
    const ok = demolishBuilding(game, r, b.uid);
    expect(ok).toBe(true);
    expect(r.buildings.some((x) => x.uid === b.uid)).toBe(false);
    expect(r.constructions.some((c) => c.targetUid === b.uid)).toBe(false);
    expect(r.cash).toBeGreaterThan(cashAfterStart + paid * 0.3);
  });
});

describe('부지 슬롯', () => {
  it('업그레이드는 부지 슬롯을 쓰지 않는다', () => {
    const game = makeGame({ regionId: 'busan' });
    const r = game.regions.find((x) => x.id === 'busan')!;
    r.cash = 9000;
    const before = slotsUsed(r);
    upgradeBuilding(game, r, r.buildings[0].uid);
    expect(slotsUsed(r)).toBe(before);
  });

  it('건설·증축을 반복해도 부지 사용량은 최대치를 넘지 않는다', () => {
    const game = makeGame({ regionId: 'seoul', seed: 9 });
    const r = game.regions.find((x) => x.id === 'seoul')!;
    r.cash = 20000;
    for (const id of ['B01', 'B01', 'B04', 'A03', 'D02', 'F02', 'E04', 'C01', 'F06', 'B02', 'A07', 'D01']) {
      startConstruction(game, r, id);
    }
    for (const b of r.buildings.slice(0, 4)) upgradeBuilding(game, r, b.uid);
    expect(slotsUsed(r)).toBeLessThanOrEqual(slotsTotalOf(r));
    expect(freeSlots(r)).toBeGreaterThanOrEqual(0);

    // 장기 진행 후에도 모든 권역이 최대치 이내
    runDays(game, 720);
    for (const region of game.regions) {
      expect(slotsUsed(region)).toBeLessThanOrEqual(slotsTotalOf(region));
      expect(region.slotsTotal).toBe(slotsTotalOf(region));
    }
  });

  it('부지가 모자라면 새 건설이 거부된다', () => {
    const game = makeGame({ regionId: 'ulleung' });
    const r = game.regions.find((x) => x.id === 'ulleung')!;
    r.cash = 20000;
    let guard = 0;
    while (freeSlots(r) > 0 && guard < 40) {
      const res = startConstruction(game, r, 'D01'); // 1칸짜리 파출소
      if (!res.ok) break;
      guard += 1;
    }
    expect(slotsUsed(r)).toBeLessThanOrEqual(slotsTotalOf(r));
    expect(BUILDING_BY_ID.D01.slots).toBe(1);
  });
});
