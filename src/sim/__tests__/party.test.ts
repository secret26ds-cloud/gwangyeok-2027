import { describe, expect, it } from 'vitest';
import { makeGame, runDays } from './helpers';
import { reformParty } from '../engine';
import { eligibility } from '../elections';

describe('당내 지지도 회복', () => {
  it('당 쇄신으로 당내 지지도를 올린다 (30억 · 120일 쿨다운)', () => {
    const game = makeGame({ regionId: 'seoul' });
    const party = game.parties.find((p) => p.id === game.player.partyId)!;
    party.factionSupport = 40;
    party.funds = 200;

    const res = reformParty(game);
    expect(res.ok).toBe(true);
    expect(party.factionSupport).toBe(48);
    expect(party.funds).toBe(170);

    const again = reformParty(game);
    expect(again.ok).toBe(false);
    expect(again.message).toContain('쇄신');
  });

  it('당 자금이 모자라면 쇄신할 수 없다', () => {
    const game = makeGame({ regionId: 'seoul' });
    const party = game.parties.find((p) => p.id === game.player.partyId)!;
    party.factionSupport = 40;
    party.funds = 10;
    const res = reformParty(game);
    expect(res.ok).toBe(false);
    expect(res.message).toContain('부족');
    expect(party.factionSupport).toBe(40);
  });

  it('시간이 흐르면 당내 지지도가 완만히 회복된다', () => {
    const game = makeGame({ regionId: 'seoul', seed: 3 });
    const party = game.parties.find((p) => p.id === game.player.partyId)!;
    party.factionSupport = 20;
    runDays(game, 720);
    expect(party.factionSupport).toBeGreaterThan(35);
    expect(party.factionSupport).toBeLessThanOrEqual(80);
  });

  it('쇄신을 반복하면 대선 조건(55%)에 도달할 수 있다', () => {
    const game = makeGame({ regionId: 'seoul', seed: 9 });
    const party = game.parties.find((p) => p.id === game.player.partyId)!;
    game.player.age = 45;
    game.player.performanceScore = 60;
    game.player.awareness = 60;
    party.funds = 600;
    party.corruption = 40;
    party.factionSupport = 20;

    const factionItem = () => eligibility(game).items.find((i) => i.label === '당내 지지도')!;
    expect(factionItem().ok).toBe(false);

    // 시간 회복 + 당 쇄신(쿨다운 120일)을 반복하면 조건을 넘길 수 있다
    for (let i = 0; i < 8; i++) {
      runDays(game, 120);
      party.funds = Math.max(party.funds, 60);
      reformParty(game);
    }
    expect(factionItem().ok).toBe(true);
  });
});
