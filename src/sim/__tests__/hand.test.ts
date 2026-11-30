import { describe, expect, it } from 'vitest';
import { makeGame, runDays } from './helpers';
import { drawCards, firePolicy, reshuffleHand } from '../engine';
import { POLICY_BY_ID } from '../../data/policies';
import { HAND_SIZE } from '../types';

describe('정책 카드 슬롯', () => {
  it('손패는 5칸 고정 슬롯이고 시작 시 3장이 들어 있다', () => {
    const game = makeGame();
    expect(game.hand).toHaveLength(HAND_SIZE);
    expect(game.handAges).toHaveLength(HAND_SIZE);
    expect(game.hand.filter(Boolean)).toHaveLength(3);
  });

  it('카드를 써도 다른 카드는 자기 슬롯에 그대로 있다', () => {
    const game = makeGame();
    const before = game.hand.slice();
    game.player.politicalCapital = 100;
    const slot = game.hand.findIndex((h) => !!h);
    const id = game.hand[slot]!;
    const def = POLICY_BY_ID[id];
    if (def.cost) game.regions.find((r) => r.id === game.player.regionId)!.cash = 5000;
    expect(firePolicy(game, id).ok).toBe(true);

    expect(game.hand[slot]).toBeNull();
    for (let i = 0; i < HAND_SIZE; i++) {
      if (i === slot) continue;
      expect(game.hand[i]).toBe(before[i]);
    }
  });

  it('새 카드는 빈 슬롯을 채우고, 손패가 꽉 차면 가장 오래된 슬롯만 교체한다', () => {
    const game = makeGame();
    drawCards(game, 2); // 3 → 5장
    expect(game.hand.filter(Boolean)).toHaveLength(5);
    const before = game.hand.slice();
    game.handAges = [10, 20, 30, 40, 50]; // 0번 슬롯이 가장 오래됨

    drawCards(game, 1);
    expect(game.hand.slice(1)).toEqual(before.slice(1));
    expect(game.hand[0]).not.toBe(before[0]);
    // 손패에 중복 카드가 생기지 않는다
    expect(new Set(game.hand.filter(Boolean)).size).toBe(5);
  });

  it('카드를 쓰면 빈 슬롯이 생기고 다음 드로우가 그 자리를 채운다', () => {
    const game = makeGame();
    game.player.politicalCapital = 100;
    const slot = 1;
    const id = game.hand[slot]!;
    if (POLICY_BY_ID[id].cost) game.regions.find((r) => r.id === game.player.regionId)!.cash = 5000;
    firePolicy(game, id);
    expect(game.hand[slot]).toBeNull();
    drawCards(game, 1);
    expect(game.hand[slot]).not.toBeNull();
  });

  it('덱 재구성은 3장만 남기고 슬롯을 비운다', () => {
    const game = makeGame();
    drawCards(game, 2);
    reshuffleHand(game, 3);
    expect(game.hand.filter(Boolean)).toHaveLength(3);
    expect(game.hand).toHaveLength(HAND_SIZE);
  });

  it('시간이 흐르며 카드가 들어와도 슬롯 길이는 유지된다', () => {
    const game = makeGame({ seed: 77 });
    runDays(game, 400);
    expect(game.hand).toHaveLength(HAND_SIZE);
    expect(game.hand.filter(Boolean).length).toBeLessThanOrEqual(HAND_SIZE);
    expect(game.hand.every((h) => h === null || typeof h === 'string')).toBe(true);
  });
});
