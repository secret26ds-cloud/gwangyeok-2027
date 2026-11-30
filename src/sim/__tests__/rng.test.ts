import { describe, expect, it } from 'vitest';
import { mulberry32, hashSeed, Rng, clamp } from '../rng';

describe('결정론적 난수', () => {
  it('같은 시드는 같은 수열을 만든다', () => {
    const a = new Rng(12345);
    const b = new Rng(12345);
    const seqA = Array.from({ length: 50 }, () => a.next());
    const seqB = Array.from({ length: 50 }, () => b.next());
    expect(seqA).toEqual(seqB);
  });

  it('다른 시드는 다른 수열을 만든다', () => {
    const a = new Rng(1);
    const b = new Rng(2);
    expect(a.next()).not.toBe(b.next());
  });

  it('hashSeed는 같은 입력에 같은 값을 돌려준다', () => {
    expect(hashSeed(1, 2, 3)).toBe(hashSeed(1, 2, 3));
    expect(hashSeed(1, 2, 3)).not.toBe(hashSeed(1, 2, 4));
  });

  it('범위와 확률 함수가 경계 안에 있다', () => {
    const rng = new Rng(99);
    for (let i = 0; i < 500; i++) {
      const v = rng.range(0, 10);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(10);
    }
    const fn = mulberry32(7);
    let trueCount = 0;
    for (let i = 0; i < 10000; i++) if (fn() < 0.25) trueCount++;
    expect(trueCount / 10000).toBeGreaterThan(0.2);
    expect(trueCount / 10000).toBeLessThan(0.3);
    expect(clamp(-5, 0, 100)).toBe(0);
    expect(clamp(105, 0, 100)).toBe(100);
  });
});
