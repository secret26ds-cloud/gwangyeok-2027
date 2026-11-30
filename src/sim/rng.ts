// 결정론적 난수 — 같은 시드·같은 날이면 항상 같은 결과 (기획서 3.3)
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(...nums: number[]): number {
  let h = 0x811c9dc5;
  for (const n of nums) {
    let x = Math.floor(n) | 0;
    h ^= x;
    h = Math.imul(h, 0x01000193) >>> 0;
    // 섞기
    h ^= h >>> 13;
    h = Math.imul(h, 0x5bd1e995) >>> 0;
  }
  return h >>> 0;
}

export class Rng {
  private fn: () => number;
  constructor(seed: number) {
    this.fn = mulberry32(seed >>> 0);
  }
  next(): number {
    return this.fn();
  }
  range(min: number, max: number): number {
    return min + (max - min) * this.fn();
  }
  int(min: number, max: number): number {
    return Math.floor(this.range(min, max + 1));
  }
  chance(p: number): boolean {
    return this.fn() < p;
  }
  pick<T>(arr: T[]): T {
    return arr[Math.floor(this.fn() * arr.length) % arr.length];
  }
  shuffle<T>(arr: T[]): T[] {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.fn() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

export function round2(v: number): number {
  return Math.round(v * 100) / 100;
}
