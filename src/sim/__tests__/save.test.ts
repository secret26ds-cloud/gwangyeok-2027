import { describe, expect, it } from 'vitest';
import { makeGame, runDays } from './helpers';
import { deserialize, serialize } from '../save';

describe('세이브', () => {
  it('JSON 직렬화 왕복이 상태를 보존한다', () => {
    const game = makeGame({ seed: 2027 });
    runDays(game, 90);
    const json = serialize(game);
    const back = deserialize(json);
    expect(back.absoluteDay).toBe(game.absoluteDay);
    expect(back.player.name).toBe(game.player.name);
    expect(back.regions).toHaveLength(14);
    expect(back.regions[0].cash).toBeCloseTo(game.regions[0].cash, 5);
    expect(back.parties.length).toBe(game.parties.length);
    expect(back.news.length).toBe(game.news.length);
  });

  it('잘못된 데이터는 거부한다', () => {
    expect(() => deserialize('{"foo":1}')).toThrow();
    expect(() => deserialize('not json')).toThrow();
  });

  it('불러온 세이브로 이어서 진행할 수 있다', () => {
    const game = makeGame({ seed: 88 });
    runDays(game, 120);
    const back = deserialize(serialize(game));
    const dayBefore = back.absoluteDay;
    runDays(back, 30);
    expect(back.absoluteDay).toBe(dayBefore + 30);
    expect(back.regions[0].pop).toBeGreaterThan(0);
  });
});
