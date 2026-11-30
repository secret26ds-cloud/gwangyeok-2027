import { describe, expect, it } from 'vitest';
import { makeGame, sumSupport, hasNaN } from './helpers';
import { REGION_DEFS } from '../../data/regions';
import { BUILDING_BY_ID } from '../../data/buildings';
import { CUSTOM_PARTY_ID } from '../../data/parties';
import { advanceDay } from '../engine';

describe('게임 초기화', () => {
  it('14개 권역이 모두 생성된다', () => {
    const game = makeGame();
    expect(game.regions).toHaveLength(14);
    expect(game.regions.map((r) => r.id).sort()).toEqual(REGION_DEFS.map((r) => r.id).sort());
  });

  it('플레이어 도시는 한 곳뿐이고 시장이 플레이어다', () => {
    const game = makeGame({ regionId: 'busan' });
    expect(game.regions.filter((r) => r.isPlayer)).toHaveLength(1);
    const r = game.regions.find((x) => x.id === 'busan')!;
    expect(r.isPlayer).toBe(true);
    expect(r.mayor.name).toBe('김한울');
    expect(r.mayor.partyId).toBe('minsa');
    expect(game.player.regionId).toBe('busan');
  });

  it('지역 정당 지지율 합이 100이다', () => {
    const game = makeGame();
    for (const r of game.regions) {
      expect(Math.abs(sumSupport(game, r.id) - 100)).toBeLessThan(0.5);
    }
  });

  it('슬롯 총량 = 기본 건물 슬롯 + 여유 슬롯', () => {
    const game = makeGame();
    for (const r of game.regions) {
      const def = REGION_DEFS.find((d) => d.id === r.defId)!;
      const baseSlots = def.baseBuildings.reduce((s, id) => s + (BUILDING_BY_ID[id]?.slots ?? 1), 0);
      expect(r.slotsTotal).toBe(baseSlots + def.freeSlots);
      expect(r.buildings).toHaveLength(def.baseBuildings.length);
    }
  });

  it('여당 지정이 부패도·지지율에 반영된다', () => {
    const minsa = makeGame({ rulingPartyId: 'minsa' });
    const yusu = makeGame({ rulingPartyId: 'yusu' });
    const minsaParty = minsa.parties.find((p) => p.id === 'minsa')!;
    const yusuParty = yusu.parties.find((p) => p.id === 'yusu')!;
    expect(minsaParty.isRuling).toBe(true);
    expect(minsa.parties.find((p) => p.id === 'yusu')!.isRuling).toBe(false);
    expect(minsa.parties.find((p) => p.id === 'yusu')!.isRuling).toBe(false);
    expect(minsaParty.corruption).toBeGreaterThan(30); // 32
    expect(yusu.parties.find((p) => p.id === 'yusu')!.isRuling).toBe(true);
    expect(yusu.parties.find((p) => p.id === 'minsa')!.corruption).toBeLessThan(30); // 26
  });

  it('청년당 이념이 시드 패리티로 확정된다', () => {
    const even = makeGame({ seed: 42 });
    const odd = makeGame({ seed: 43 });
    const youthEven = even.parties.find((p) => p.id === 'youth')!;
    const youthOdd = odd.parties.find((p) => p.id === 'youth')!;
    expect(youthEven.block).toBe('progressive');
    expect(youthOdd.block).toBe('conservative');
    expect(youthEven.support).toBeGreaterThan(9);
  });

  it('직접 창당 시 새 정당이 추가되고 지지기반이 반영된다', () => {
    const game = makeGame({
      partyId: CUSTOM_PARTY_ID,
      topic: undefined,
      customParty: { name: '한울당', block: 'progressive', ideologyId: 'socdem', baseSupport: 6 },
    } as never);
    const custom = game.parties.find((p) => p.id === CUSTOM_PARTY_ID)!;
    expect(custom).toBeTruthy();
    expect(custom.name).toBe('한울당');
    expect(custom.support).toBeGreaterThan(4);
    expect(custom.support).toBeLessThan(9);
    expect(game.regions.find((r) => r.isPlayer)!.support[CUSTOM_PARTY_ID]).toBeGreaterThan(4);
  });

  it('초기 상태에 NaN이 없다', () => {
    expect(hasNaN(makeGame())).toBe(false);
  });

  it('선거 일정에 지방선거·대선이 모두 있다', () => {
    const game = makeGame();
    expect(game.elections.filter((e) => e.kind === 'local').length).toBeGreaterThan(0);
    expect(game.elections.filter((e) => e.kind === 'presidential').length).toBeGreaterThan(0);
    expect(game.elections[0].dateDay).toBe(1084);
  });

  it('같은 시드·같은 선택이면 200일 뒤에도 같은 상태다', () => {
    const a = makeGame({ seed: 777 });
    const b = makeGame({ seed: 777 });
    for (let i = 0; i < 200; i++) {
      advanceDay(a);
      advanceDay(b);
      if (a.pending.length && b.pending.length) {
        a.pending = [];
        b.pending = [];
        a.paused = false;
        b.paused = false;
      }
    }
    expect(a.regions.map((r) => Math.round(r.economy * 100))).toEqual(b.regions.map((r) => Math.round(r.economy * 100)));
    expect(a.regions.map((r) => Math.round(r.cash))).toEqual(b.regions.map((r) => Math.round(r.cash)));
  });
});
