import { describe, expect, it } from 'vitest';
import { makeGame, runDays } from './helpers';
import { advanceDay, evaluateCrisis, isCityCollapsed, removeFromOffice, resolvePending } from '../engine';
import type { GameState, PendingEvent } from '../types';
import { deserialize, serialize } from '../save';

function deepCrisis(regionId = 'busan') {
  const game = makeGame({ regionId, seed: 777 });
  const r = game.regions.find((x) => x.id === regionId)!;
  const party = game.parties.find((p) => p.id === game.player.partyId)!;
  r.debt = 3500;
  r.chaos = 62;
  party.corruption = 85;
  game.player.approval = 20;
  return { game, r, party };
}

/** 탄핵 이벤트는 자동 해결하지 않고 나타날 때까지만 진행한다 */
function runUntilImpeach(game: GameState, maxDays = 60): PendingEvent {
  for (let i = 0; i < maxDays; i++) {
    advanceDay(game);
    const imp = game.pending.find((p) => p.kind === 'impeach');
    if (imp) return imp;
    // 다른 이벤트만 무난하게 처리
    let guard = 0;
    while (game.pending.some((p) => p.pauseGame) && guard < 5) {
      const p = game.pending.find((x) => x.pauseGame)!;
      resolvePending(game, p.uid, p.kind === 'company' ? 2 : 0);
      guard++;
    }
  }
  throw new Error('탄핵 이벤트가 발동하지 않음');
}

describe('채무·부패·도시 파탄 위기와 탄핵/불신임 (v1.2)', () => {
  it('평시에는 위기 등급이 0이다', () => {
    for (const rid of ['seoul', 'busan', 'ulleung']) {
      const game = makeGame({ regionId: rid });
      expect(evaluateCrisis(game).severity).toBe(0);
      expect(isCityCollapsed(game.regions.find((r) => r.id === rid)!)).toBe(false);
    }
  });

  it('부채·부패·혼란이 겹치면 위기 등급이 오른다', () => {
    const { game } = deepCrisis();
    const info = evaluateCrisis(game);
    expect(info.severity).toBeGreaterThanOrEqual(2);
    expect(info.reasons.join(' ')).toContain('부채');
    expect(info.risk).toBeGreaterThan(0.5);
  });

  it('도시 기능이 무너지면(건물 0·주거 붕괴) 파탄으로 본다', () => {
    const game = makeGame({ regionId: 'busan' });
    const r = game.regions.find((x) => x.id === 'busan')!;
    r.housing = r.pop * 0.6;
    expect(isCityCollapsed(r)).toBe(true);
    r.housing = r.pop;
    r.buildings = [];
    expect(isCityCollapsed(r)).toBe(true);
  });

  it('위기가 이어지면 매달 지지율이 크게 떨어진다', () => {
    const { game } = deepCrisis();
    const before = game.player.approval;
    runUntilImpeach(game);
    expect(game.crisis.months).toBeGreaterThanOrEqual(1);
    expect(game.crisis.severity).toBeGreaterThanOrEqual(2);
    expect(game.player.approval).toBeLessThan(before - 2);
  });

  it('부패 80↑ + 지지율 25% 미만이면 탄핵 소추 이벤트가 발동한다', () => {
    const { game } = deepCrisis();
    const imp = runUntilImpeach(game);
    expect(imp.choices).toHaveLength(2);
    expect(Number(imp.meta?.risk)).toBeGreaterThan(50);
    expect(game.paused).toBe(true);
  });

  it('소추를 수용하면 즉시 야인으로 돌아간다', () => {
    const { game, r } = deepCrisis();
    const imp = runUntilImpeach(game);
    resolvePending(game, imp.uid, 0);
    expect(game.player.isIncumbent).toBe(false);
    expect(game.player.isPresident).toBe(false);
    expect(r.isPlayer).toBe(false);
    expect(game.crisis.removed).toBe(1);
    expect(game.player.approval).toBeLessThanOrEqual(30);
    expect(game.news.some((n) => n.text.includes('[파면]'))).toBe(true);
  });

  it('불신임 투표에서 살아남으면 지지율·혼란 페널티만 남는다', () => {
    const { game, r } = deepCrisis();
    const imp = runUntilImpeach(game);
    imp.meta = { risk: 0 };
    const approval = game.player.approval;
    resolvePending(game, imp.uid, 1);
    expect(game.player.isIncumbent).toBe(true);
    expect(r.isPlayer).toBe(true);
    expect(game.crisis.survived).toBe(1);
    expect(game.player.approval).toBeLessThanOrEqual(approval - 4);
  });

  it('탄핵 시도는 300일 쿨다운을 지킨다', () => {
    const { game } = deepCrisis();
    const imp = runUntilImpeach(game);
    imp.meta = { risk: 0 };
    resolvePending(game, imp.uid, 1);
    const attempts = game.crisis.attempts;
    runDays(game, 60);
    expect(game.pending.some((p) => p.kind === 'impeach')).toBe(false);
    expect(game.crisis.attempts).toBe(attempts);
  });

  it('파면 후에는 야인 루프로 넘어가고 시장 권한이 상대 당으로 간다', () => {
    const { game, r } = deepCrisis();
    const msg = removeFromOffice(game, '불신임 투표 가결');
    expect(msg).toContain('상실');
    expect(r.mayor.partyId).not.toBe(game.player.partyId);
    expect(r.mayor.name).toContain('권한대행');
  });

  it('구 세이브에는 crisis 기본값이 채워진다', () => {
    const game = makeGame({ regionId: 'seoul' });
    const raw = JSON.parse(serialize(game));
    delete raw.crisis;
    const loaded = deserialize(JSON.stringify(raw));
    expect(loaded.crisis).toEqual({ months: 0, severity: 0, lastAttemptDay: -9999, attempts: 0, survived: 0, removed: 0 });
  });
});
