import { describe, expect, it } from 'vitest';
import { makeGame, runDays } from './helpers';
import { fireNationalPolicy, nationalCooldownLeft, presidentAction } from '../engine';
import { POLICY_BY_ID } from '../../data/policies';

describe('대통령 카드 쿨다운 (v1.2)', () => {
  it('감사원 특검은 한 번 쓰면 쿨다운 동안 다시 쓸 수 없다', () => {
    const game = makeGame({ regionId: 'seoul' });
    game.player.isPresident = true;
    game.player.politicalCapital = 60;
    game.regions.find((r) => r.id === 'seoul')!.cash = 500;

    const first = fireNationalPolicy(game, 'X08');
    expect(first.ok).toBe(true);
    expect(game.policyCooldowns.X08).toBe(game.absoluteDay + POLICY_BY_ID.X08.cooldown);
    expect(nationalCooldownLeft(game, 'X08')).toBe(POLICY_BY_ID.X08.cooldown);

    const second = fireNationalPolicy(game, 'X08');
    expect(second.ok).toBe(false);
    expect(second.reason).toContain('쿨다운');

    // 정치자본은 첫 발동분만 소모된다
    expect(game.player.politicalCapital).toBe(60 - POLICY_BY_ID.X08.pc);
  });

  it('쿨다운이 지나면 다시 쓸 수 있고, 예산도 함께 소모된다', () => {
    const game = makeGame({ regionId: 'seoul' });
    game.player.isPresident = true;
    game.player.politicalCapital = 80;
    const r = game.regions.find((x) => x.id === 'seoul')!;
    r.cash = 500;
    const cash0 = r.cash;
    expect(fireNationalPolicy(game, 'X08').ok).toBe(true);
    expect(r.cash).toBe(cash0 - (POLICY_BY_ID.X08.cost ?? 0));

    runDays(game, POLICY_BY_ID.X08.cooldown + 1);
    game.player.politicalCapital = 80;
    r.cash = 500;
    expect(nationalCooldownLeft(game, 'X08')).toBe(0);
    expect(fireNationalPolicy(game, 'X08').ok).toBe(true);
  }, 20000);

  it('예산이 없으면 특검을 쓸 수 없다', () => {
    const game = makeGame({ regionId: 'busan' });
    game.player.isPresident = true;
    game.player.politicalCapital = 60;
    game.regions.find((r) => r.id === 'busan')!.cash = 5;
    const res = fireNationalPolicy(game, 'X08');
    expect(res.ok).toBe(false);
    expect(res.reason).toContain('예산');
  });

  it('교부금 재배분·국책 인프라도 쿨다운과 정치자본을 지킨다', () => {
    const game = makeGame({ regionId: 'seoul' });
    game.player.isPresident = true;
    game.player.politicalCapital = 60;
    const target = game.regions.find((r) => r.id === 'gangwon')!;
    target.cash = 100;

    const a = presidentAction(game, 'X02', 'gangwon');
    expect(a.ok).toBe(true);
    expect(game.policyCooldowns.X02).toBeGreaterThan(game.absoluteDay);
    expect(target.cash).toBeGreaterThan(400);

    const b = presidentAction(game, 'X02', 'gangwon');
    expect(b.ok).toBe(false);
    expect(b.message).toContain('쿨다운');

    const c = presidentAction(game, 'X01', 'gangwon');
    expect(c.ok).toBe(true);
    // X01은 20억/월 흑자 modifier를 만든다
    expect(target.modifiers.some((m) => m.id === 'X01' && (m.monthlyCost ?? 0) < 0)).toBe(true);
    const d = presidentAction(game, 'X01', 'gangwon');
    expect(d.ok).toBe(false);
  });

  it('감사원 특검은 모든 정당 부패도를 낮추되 반복 사용으로 0에 고정할 수 없다', () => {
    const game = makeGame({ regionId: 'seoul' });
    game.player.isPresident = true;
    game.player.politicalCapital = 100;
    game.regions.find((r) => r.id === 'seoul')!.cash = 1000;
    for (const p of game.parties) p.corruption = 90;
    const mine = game.parties.find((p) => p.id === game.player.partyId)!;
    const before = mine.corruption;
    fireNationalPolicy(game, 'X08');
    expect(mine.corruption).toBeLessThan(before);
    const afterOne = mine.corruption;
    for (let i = 0; i < 5; i++) fireNationalPolicy(game, 'X08');
    expect(mine.corruption).toBeCloseTo(afterOne, 5);
  });
});
