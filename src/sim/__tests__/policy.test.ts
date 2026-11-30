import { describe, expect, it } from 'vitest';
import { makeGame } from './helpers';
import { firePolicy, fireNationalPolicy } from '../engine';
import { POLICY_BY_ID } from '../../data/policies';
import { computeIncome } from '../economy';

describe('정책 카드', () => {
  it('정치자본·예산을 쓰고 쿨다운이 걸린다', () => {
    const game = makeGame();
    const before = game.player.politicalCapital;
    const res = firePolicy(game, 'P01');
    expect(res.ok).toBe(true);
    expect(game.player.politicalCapital).toBeCloseTo(before - 5, 5);
    expect(game.policyCooldowns.P01).toBe(game.absoluteDay + POLICY_BY_ID.P01.cooldown);
    const again = firePolicy(game, 'P01');
    expect(again.ok).toBe(false);
    expect(again.reason).toContain('쿨다운');
  });

  it('지방세 인하는 실제로 세수를 줄인다', () => {
    const game = makeGame({ regionId: 'seoul' });
    const r = game.regions.find((x) => x.id === 'seoul')!;
    const before = computeIncome(game, r).tax;
    game.player.politicalCapital = 50;
    firePolicy(game, 'P01');
    const after = computeIncome(game, r).tax;
    expect(after).toBeLessThan(before);
  });

  it('정치자본이 모자라면 발동할 수 없다', () => {
    const game = makeGame();
    game.player.politicalCapital = 0;
    const res = firePolicy(game, 'P10');
    expect(res.ok).toBe(false);
    expect(res.reason).toContain('정치자본');
  });

  it('예산이 필요한 카드는 현금을 요구한다', () => {
    const game = makeGame();
    const r = game.regions.find((x) => x.id === game.player.regionId)!;
    game.player.politicalCapital = 60;
    r.cash = 5;
    const res = firePolicy(game, 'P09'); // cost 30
    expect(res.ok).toBe(false);
    expect(res.reason).toContain('예산');
  });

  it('복지 확대는 지지율을 올리고 재정 지출을 만든다', () => {
    const game = makeGame();
    const r = game.regions.find((x) => x.id === game.player.regionId)!;
    game.player.politicalCapital = 60;
    const before = game.player.approval;
    const res = firePolicy(game, 'P07');
    expect(res.ok).toBe(true);
    expect(game.player.approval).toBeGreaterThan(before);
    expect(r.modifiers.some((m) => m.id === 'P07' && m.monthlyCost === 25)).toBe(true);
  });

  it('반부패 카드는 당 부패도를 낮춘다', () => {
    const game = makeGame();
    const party = game.parties.find((p) => p.id === game.player.partyId)!;
    party.corruption = 60;
    game.player.politicalCapital = 60;
    const res = firePolicy(game, 'P21');
    expect(res.ok).toBe(true);
    expect(party.corruption).toBeLessThan(52);
  });

  it('대통령 카드는 대통령만 쓸 수 있다', () => {
    const game = makeGame();
    game.player.politicalCapital = 50;
    const notYet = fireNationalPolicy(game, 'X09');
    expect(notYet.ok).toBe(false);
    game.player.isPresident = true;
    const ok = fireNationalPolicy(game, 'X09');
    expect(ok.ok).toBe(true);
  });
});
