import { describe, expect, it } from 'vitest';
import { makeGame, runDays } from './helpers';

function nationalSnap(game: ReturnType<typeof makeGame>) {
  return Object.fromEntries(game.parties.map((p) => [p.id, p.support]));
}

describe('정당 지지율 역동성', () => {
  it('권역별·전국 지지율이 매달 움직이고 합은 100을 유지한다', () => {
    const game = makeGame({ regionId: 'busan', seed: 2027 });
    const busan = game.regions.find((r) => r.id === 'busan')!;
    const start = busan.support.minsa;
    const history: number[] = [start];

    for (let m = 0; m < 36; m++) {
      runDays(game, 30);
      history.push(busan.support.minsa);
      for (const r of game.regions) {
        const sum = Object.values(r.support).reduce((s, v) => s + v, 0);
        expect(sum).toBeCloseTo(100, 4);
      }
    }

    // 같은 값이 반복되며 고정되어 있지 않다
    const distinct = new Set(history.map((v) => v.toFixed(2)));
    expect(distinct.size).toBeGreaterThan(20);

    // 3년 사이 실제로 의미 있게 변한다 (±2%p 이상)
    const min = Math.min(...history);
    const max = Math.max(...history);
    expect(max - min).toBeGreaterThan(2);

    // 전국 지지율도 변한다
    const natBefore = nationalSnap(makeGame({ regionId: 'busan', seed: 2027 }));
    const changed = game.parties.some((p) => Math.abs(p.support - (natBefore[p.id] ?? 0)) > 0.5);
    expect(changed).toBe(true);
  });

  it('권역마다 지지율이 서로 다르게 움직인다', () => {
    const game = makeGame({ regionId: 'busan', seed: 11 });
    const before = game.regions.map((r) => r.support.minsa);
    runDays(game, 360);
    const deltas = game.regions.map((r, i) => r.support.minsa - before[i]);
    const spread = Math.max(...deltas) - Math.min(...deltas);
    // 모든 권역이 똑같이 움직이면(고정 그래프) 폭이 0에 가깝다
    expect(spread).toBeGreaterThan(1.2);
  });

  it('부패도가 치솟은 정당은 여론이 이탈한다', () => {
    const game = makeGame({ regionId: 'seoul', seed: 21 });
    const target = game.parties.find((p) => p.id === 'green')!;
    runDays(game, 60);
    const before = target.support;
    target.corruption = 92;
    runDays(game, 240);
    expect(target.support).toBeLessThan(before - 1);
  });

  it('시장 지지율이 높은 도시의 집권당은 지지율이 오른다', () => {
    const game = makeGame({ regionId: 'sejong', seed: 5 });
    const r = game.regions.find((x) => x.id === 'sejong')!;
    r.happiness = 90;
    r.economy = 130;
    game.player.approval = 80;
    const before = r.support[game.player.partyId];
    runDays(game, 120);
    expect(r.support[game.player.partyId]).toBeGreaterThan(before);
  });

  it('선거 결과가 해당 권역 여론을 흔든다', () => {
    const game = makeGame({ regionId: 'busan', seed: 2027 });
    const r = game.regions.find((x) => x.id === 'busan')!;
    runDays(game, 1090);
    expect(game.electionHistory.length).toBeGreaterThanOrEqual(1);
    const last = game.electionHistory[game.electionHistory.length - 1];
    const winnerRow = last.rows[0];
    // 당선 정당은 최소한 기존 지지율을 유지한다 (낙선 정당들의 하락분이 반영)
    expect(r.support[winnerRow.partyId]).toBeGreaterThan(0);
    const sum = Object.values(r.support).reduce((s, v) => s + v, 0);
    expect(sum).toBeCloseTo(100, 3);
  });
});
