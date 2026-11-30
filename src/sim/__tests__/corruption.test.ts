import { describe, expect, it } from 'vitest';
import { makeGame } from './helpers';
import { corruptionTier, exposureChance, fraudBaseRate, fraudChance, scandalChance } from '../corruption';
import { applyPresidentCorruption } from '../corruption';
import { Rng } from '../rng';
import { createLocalElection } from '../elections';
import { finishElection } from '../engine';

describe('부패도 · 부정선거', () => {
  it('부패도 5단계 페널티', () => {
    expect(corruptionTier(10).name).toBe('청렴');
    expect(corruptionTier(30).name).toBe('양호');
    expect(corruptionTier(50).name).toBe('주의');
    expect(corruptionTier(70).name).toBe('심각');
    expect(corruptionTier(90).name).toBe('극심');
    expect(corruptionTier(90).tax).toBeLessThan(0);
    expect(corruptionTier(90).build).toBeGreaterThan(0.2);
  });

  it('부패 80 미만에서는 부정선거 확률이 0이다', () => {
    expect(fraudBaseRate(0)).toBe(0);
    expect(fraudBaseRate(79.9)).toBe(0);
    const game = makeGame();
    for (const p of game.parties) p.corruption = 70;
    expect(fraudChance(game).chance).toBe(0);
    expect(fraudChance(game).partyId).toBeNull();
  });

  it('부패 100에서는 확률이 열리지만 6%를 넘지 않는다', () => {
    const game = makeGame({ difficulty: 'hardcore' });
    const top = game.parties[0];
    top.corruption = 100;
    const region = game.regions.find((r) => r.id === game.player.regionId)!;
    region.chaos = 100;
    const fc = fraudChance(game);
    expect(fc.partyId).toBe(top.id);
    expect(fc.chance).toBeGreaterThan(0);
    expect(fc.chance).toBeLessThanOrEqual(0.06);
  });

  it('부정선거가 발동하면 최부패 당이 강제 승리하고 신뢰가 급락한다', () => {
    const game = makeGame({ regionId: 'busan', difficulty: 'hardcore' });
    const region = game.regions.find((r) => r.id === 'busan')!;
    for (const k of Object.keys(region.support)) region.support[k] = 1;
    region.support.yusu = 60;
    const yusu = game.parties.find((p) => p.id === 'yusu')!;
    yusu.corruption = 100;
    region.chaos = 90;

    const e = createLocalElection(game, 1084);
    const rng = new Rng(1);
    rng.chance = () => true; // 부정선거 강제 발동
    finishElection(game, e, rng);

    const result = game.electionHistory[0];
    expect(result.fraudulent).toBe(true);
    expect(result.winnerPartyId).toBe('yusu');
    expect(game.player.trust).toBeLessThan(0);
    expect(game.player.trust).toBeGreaterThanOrEqual(-50);
    expect(region.chaos).toBeGreaterThan(60);
    expect(game.stats.fraudTriggered).toBe(1);
  });

  it('스캔들·발각 확률이 부패도에 따라 증가한다', () => {
    expect(scandalChance(10, 20)).toBeLessThan(scandalChance(80, 20));
    expect(scandalChance(80, 80)).toBeGreaterThan(scandalChance(80, 20));
    expect(exposureChance(100, 100)).toBeGreaterThan(exposureChance(30, 20));
  });

  it('대통령 행보가 집권당 부패를 올리고 야당을 낮춘다', () => {
    const game = makeGame({ rulingPartyId: 'minsa' });
    const minsa = game.parties.find((p) => p.id === 'minsa')!;
    const yusu = game.parties.find((p) => p.id === 'yusu')!;
    const beforeM = minsa.corruption;
    const beforeY = yusu.corruption;
    applyPresidentCorruption(game, 6, -4);
    expect(minsa.corruption).toBeGreaterThan(beforeM);
    expect(yusu.corruption).toBeLessThan(beforeY);
  });
});
