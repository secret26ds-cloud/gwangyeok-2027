import { describe, expect, it } from 'vitest';
import { MAP_SHAPES, ULLEUNG_INSET } from '../../data/mapPaths';
import { REGION_DEFS } from '../../data/regions';
import { PARTY_DEFS } from '../../data/parties';

function numbers(path: string): number[] {
  return (path.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
}

function bbox(path: string) {
  const nums = numbers(path);
  const xs = nums.filter((_, i) => i % 2 === 0);
  const ys = nums.filter((_, i) => i % 2 === 1);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
}

function rgbDistance(a: string, b: string): number {
  const parse = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const [r1, g1, b1] = parse(a);
  const [r2, g2, b2] = parse(b);
  return Math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2);
}

describe('전국 지도 데이터', () => {
  it('14개 권역이 모두 도형을 갖는다', () => {
    expect(MAP_SHAPES).toHaveLength(14);
    expect(REGION_DEFS).toHaveLength(14);
    for (const def of REGION_DEFS) {
      expect(MAP_SHAPES.some((s) => s.id === def.id)).toBe(true);
    }
  });

  it('모든 경로가 viewBox(0 0 620 800) 안의 유효한 좌표로 이루어진다', () => {
    for (const shape of MAP_SHAPES) {
      const path = shape.path;
      expect(path.startsWith('M')).toBe(true);
      expect(path.trimEnd().endsWith('Z')).toBe(true);
      const nums = numbers(path);
      expect(nums.length).toBeGreaterThan(20);
      expect(nums.every((n) => Number.isFinite(n))).toBe(true);
      for (let i = 0; i < nums.length; i += 2) {
        expect(nums[i]).toBeGreaterThanOrEqual(0);
        expect(nums[i]).toBeLessThanOrEqual(620);
        expect(nums[i + 1]).toBeGreaterThanOrEqual(0);
        expect(nums[i + 1]).toBeLessThanOrEqual(800);
      }
      expect(Number.isFinite(shape.labelX)).toBe(true);
      expect(Number.isFinite(shape.labelY)).toBe(true);
    }
  });

  it('권역들이 서로 맞닿아 한반도 실루엣을 이룬다', () => {
    const boxes = Object.fromEntries(MAP_SHAPES.map((s) => [s.id, bbox(s.path)]));
    // 전체 육지의 가로/세로 비율 — 흩어진 블록 모양이면 이 범위를 벗어난다
    const all = MAP_SHAPES.filter((s) => s.id !== 'ulleung').map((s) => boxes[s.id]);
    const x0 = Math.min(...all.map((b) => b.x0));
    const x1 = Math.max(...all.map((b) => b.x1));
    const y0 = Math.min(...all.map((b) => b.y0));
    const y1 = Math.max(...all.map((b) => b.y1));
    const ratio = (x1 - x0) / (y1 - y0);
    expect(ratio).toBeGreaterThan(0.5);
    expect(ratio).toBeLessThan(0.85);

    // 서울은 경기 안쪽에, 인천은 서울 서쪽에 있다
    const seoul = boxes.seoul;
    const gyeonggi = boxes.gyeonggi;
    expect(seoul.x0).toBeGreaterThan(gyeonggi.x0);
    expect(seoul.x1).toBeLessThan(gyeonggi.x1);
    expect(seoul.y0).toBeGreaterThan(gyeonggi.y0);
    expect(seoul.y1).toBeLessThan(gyeonggi.y1);
    expect(boxes.incheon.x0).toBeLessThan(seoul.x0);

    // 세종은 충남·충북 사이, 제주는 남쪽 섬
    expect(boxes.sejong.y0).toBeGreaterThan(boxes.chungnam.y0);
    expect(boxes.jeju.y0).toBeGreaterThan(boxes.jeonnam.y1);

    // 이웃 권역의 경계 상자가 실제로 맞닿아 있다 (1차 구현의 떨어진 다각형 회귀 방지)
    const touches = (a: string, b: string) => {
      const A = boxes[a];
      const B = boxes[b];
      return A.x0 <= B.x1 && B.x0 <= A.x1 && A.y0 <= B.y1 && B.y0 <= A.y1;
    };
    for (const [a, b] of [
      ['gyeonggi', 'gangwon'],
      ['gyeonggi', 'chungbuk'],
      ['chungbuk', 'gyeongbuk'],
      ['jeonbuk', 'jeonnam'],
      ['gyeongnam', 'busan'],
      ['gyeongbuk', 'gyeongnam'],
    ]) {
      expect(touches(a, b)).toBe(true);
    }
  });

  it('울릉·독도는 인셋 박스 안에 들어간다', () => {
    const ul = MAP_SHAPES.find((s) => s.id === 'ulleung')!;
    const box = bbox(ul.path);
    expect(box.x0).toBeGreaterThanOrEqual(ULLEUNG_INSET.x);
    expect(box.x1).toBeLessThanOrEqual(ULLEUNG_INSET.x + ULLEUNG_INSET.w);
    expect(box.y0).toBeGreaterThanOrEqual(ULLEUNG_INSET.y);
    expect(box.y1).toBeLessThanOrEqual(ULLEUNG_INSET.y + ULLEUNG_INSET.h);
    expect(ul.small).toBe(true);
  });

  it('작은 권역은 배지 라벨과 지시선 좌표를 갖는다', () => {
    for (const id of ['seoul', 'incheon', 'sejong', 'busan']) {
      const shape = MAP_SHAPES.find((s) => s.id === id)!;
      expect(shape.small).toBe(true);
      expect(Number.isFinite(shape.anchorX)).toBe(true);
      expect(Number.isFinite(shape.anchorY)).toBe(true);
    }
  });
});

describe('정당 색 구분', () => {
  it('청년당과 녹색시대당 색이 확실히 구분된다', () => {
    const youth = PARTY_DEFS.find((p) => p.id === 'youth')!;
    const green = PARTY_DEFS.find((p) => p.id === 'green')!;
    expect(youth.color).toBe('#06B6D4');
    expect(youth.color).not.toBe(green.color);
    expect(rgbDistance(youth.color, green.color)).toBeGreaterThan(80);
  });

  it('모든 정당 색이 서로 구분되는 거리를 유지한다', () => {
    const list = PARTY_DEFS;
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        expect(rgbDistance(list[i].color, list[j].color)).toBeGreaterThan(45);
      }
    }
  });
});
