import { describe, expect, it } from 'vitest';
import { makeGame } from './helpers';
import { activateWorldEvent, advanceDay, resolvePending } from '../engine';
import { WORLD_EVENT_BY_ID, WORLD_EVENTS } from '../../data/worldEvents';
import { CITIZEN_EVENT_BY_ID } from '../../data/citizenEvents';
import { REGION_DEFS } from '../../data/regions';

const PENINSULA = ['K01', 'K02', 'K03', 'K04', 'K05', 'K06', 'K07', 'K08', 'K09', 'K10'];

describe('한반도 정세 이벤트 (v1.2)', () => {
  it('한반도 정세 이벤트가 8종 이상 추가돼 있다', () => {
    expect(PENINSULA.length).toBeGreaterThanOrEqual(8);
    for (const id of PENINSULA) {
      const def = WORLD_EVENT_BY_ID[id];
      expect(def, id).toBeTruthy();
      expect(def.name.length).toBeGreaterThan(3);
      expect(def.days).toBeGreaterThan(0);
      expect(def.annualChance).toBeGreaterThan(0);
    }
    // 기존 16종 + 한반도 10종
    expect(WORLD_EVENTS.length).toBe(26);
  });

  it('모든 한반도 이벤트가 실제 권역 태그와 맞물린다', () => {
    const allTags = new Set(REGION_DEFS.flatMap((r) => r.tags));
    for (const id of PENINSULA) {
      const def = WORLD_EVENT_BY_ID[id];
      const tags = [...Object.keys(def.benefitTags), ...Object.keys(def.harmTags)].filter((t) => t !== '*');
      expect(tags.length, id).toBeGreaterThan(0);
      expect(tags.some((t) => allTags.has(t)), `${id} 태그 ${tags.join(',')}`).toBe(true);
    }
  });

  it('서해 NLL 긴장은 서해안을 때리고 방산은 그 충격을 완화한다', () => {
    const game = makeGame({ regionId: 'seoul' });
    const chungnam = game.regions.find((r) => r.id === 'chungnam')!; // 서해안
    const gyeongnam = game.regions.find((r) => r.id === 'gyeongnam')!; // 방산 + 항만
    const busan = game.regions.find((r) => r.id === 'busan')!; // 항만
    const before = game.world.indices.geopolitics;
    activateWorldEvent(game, 'K03');
    expect(game.world.indices.geopolitics).toBeGreaterThan(before);
    const harm = chungnam.modifiers.find((m) => m.id === 'we-K03');
    expect(harm?.effect.economy ?? 0).toBeLessThan(0);
    const gyeongnamEffect = gyeongnam.modifiers.find((m) => m.id === 'we-K03')?.effect.economy ?? 0;
    const busanEffect = busan.modifiers.find((m) => m.id === 'we-K03')?.effect.economy ?? 0;
    // 방산 특수가 항만 타격을 완화한다
    expect(gyeongnamEffect).toBeGreaterThan(busanEffect);
    expect(game.news.some((n) => n.text.includes('서해 NLL'))).toBe(true);
  });

  it('중국 단체관광 재개는 제주 관광 수입을 끌어올린다', () => {
    const game = makeGame({ regionId: 'jeju' });
    const jeju = game.regions.find((r) => r.id === 'jeju')!;
    const before = game.world.indices.tourist;
    activateWorldEvent(game, 'K07');
    expect(game.world.indices.tourist).toBeGreaterThan(before);
    expect(jeju.modifiers.some((m) => m.id === 'wet-K07' && (m.effect.tourism ?? 0) > 0)).toBe(true);
  });

  it('개성공단 재가동은 접경(강원)과 제조(경기)에 경제 효과를 준다', () => {
    const game = makeGame({ regionId: 'seoul' });
    const gangwon = game.regions.find((r) => r.id === 'gangwon')!;
    const gyeonggi = game.regions.find((r) => r.id === 'gyeonggi')!;
    activateWorldEvent(game, 'K02');
    for (const r of [gangwon, gyeonggi]) {
      const m = r.modifiers.find((x) => x.id === 'we-K02');
      expect(m?.effect.economy ?? 0).toBeGreaterThan(0);
    }
  });

  it('일본 수출규제는 전자·철강·관광 권역에 타격을 준다', () => {
    const game = makeGame({ regionId: 'seoul' });
    const gyeongbuk = game.regions.find((r) => r.id === 'gyeongbuk')!; // 전자·철강
    const jeju = game.regions.find((r) => r.id === 'jeju')!; // 관광
    activateWorldEvent(game, 'K08');
    expect(gyeongbuk.modifiers.find((m) => m.id === 'we-K08')?.effect.economy ?? 0).toBeLessThan(0);
    expect(jeju.modifiers.some((m) => m.id === 'wet-K08' && (m.effect.tourism ?? 0) < 0)).toBe(true);
  });

  it('접경·도서 시민 이벤트 4종이 태그에 맞게 발동한다', () => {
    for (const id of ['C25', 'C26', 'C27', 'C28']) {
      expect(CITIZEN_EVENT_BY_ID[id], id).toBeTruthy();
    }
    const game = makeGame({ regionId: 'gangwon' });
    const r = game.regions.find((x) => x.id === 'gangwon')!;
    const before = r.cash;
    game.pending.push({
      uid: 'ev-test',
      kind: 'citizen',
      defId: 'C25',
      title: '접경지역 군사훈련 소음 갈등',
      body: 'test',
      choices: CITIZEN_EVENT_BY_ID.C25.choices.map((c) => ({ label: c.label, desc: c.desc })),
      createdDay: game.absoluteDay,
      regionId: 'gangwon',
      pauseGame: false,
    });
    resolvePending(game, 'ev-test', 0);
    expect(r.cash).toBeLessThan(before);
    expect(game.news.length).toBeGreaterThan(0);
  });

  it('한반도 이벤트는 장기 시뮬레이션에서 실제로 발동한다', () => {
    // 발생 확률이 연 6~11%이므로 6년(시드 3개)이면 최소 1회는 나온다
    let fired = 0;
    for (const seed of [11, 2027, 991]) {
      const game = makeGame({ regionId: 'gangwon', seed });
      for (let d = 0; d < 2160; d++) {
        // advanceDay만 돌려 이벤트 선택이 끼어들지 않게 한다
        advanceDay(game);
        while (game.pending.some((p) => p.pauseGame)) {
          const p = game.pending.find((x) => x.pauseGame)!;
          resolvePending(game, p.uid, p.kind === 'company' ? 2 : p.kind === 'impeach' ? 1 : 0);
        }
      }
      fired += game.world.active.filter((e) => e.id.startsWith('K')).length;
      fired += game.news.filter((n) => n.text.includes('[국제]') && /남북|개성|NLL|미사일|방산|한미|중국 단체|일본 수출|DMZ|북한/.test(n.text)).length;
    }
    expect(fired).toBeGreaterThan(0);
  }, 30000);
});
