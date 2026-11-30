import type { GameState, StartOptions } from '../types';
import { advanceDay, resolvePending, setupGame } from '../engine';

export function makeGame(overrides: Partial<StartOptions> = {}): GameState {
  const opts: StartOptions = {
    seed: 42,
    difficulty: 'normal',
    regionId: 'busan',
    partyId: 'minsa',
    rulingPartyId: 'yusu',
    characterName: '김한울',
    age: 41,
    gender: 'male',
    background: 'bureaucrat',
    ...overrides,
  };
  return setupGame(opts);
}

/** 지정한 일수만큼 진행. 결정 이벤트는 '무난한 선택'으로 처리한다. */
export function runDays(game: GameState, days: number, choice?: number) {
  for (let i = 0; i < days; i++) {
    advanceDay(game);
    let guard = 0;
    while (game.pending.some((p) => p.pauseGame) && guard < 10) {
      const p = game.pending.find((x) => x.pauseGame)!;
      let idx = choice ?? 0;
      if (choice === undefined) {
        if (p.kind === 'company') idx = 2; // 거절 — 무행동 기준선
        else if (p.kind === 'scandal') idx = 0; // 사과·문책
        else if (p.kind === 'impeach') idx = 1; // 표결로 버티기 (자동 사임 방지)
      }
      resolvePending(game, p.uid, idx);
      guard++;
    }
  }
}

export function sumSupport(game: GameState, regionId: string): number {
  const r = game.regions.find((x) => x.id === regionId)!;
  return Object.values(r.support).reduce((s, v) => s + v, 0);
}

export function hasNaN(game: GameState): boolean {
  return game.regions.some(
    (r) =>
      !Number.isFinite(r.pop) ||
      !Number.isFinite(r.economy) ||
      !Number.isFinite(r.safety) ||
      !Number.isFinite(r.env) ||
      !Number.isFinite(r.tourism) ||
      !Number.isFinite(r.chaos) ||
      !Number.isFinite(r.happiness) ||
      !Number.isFinite(r.cash) ||
      !Number.isFinite(r.monthlyIncome) ||
      !Number.isFinite(r.monthlyCost),
  );
}
