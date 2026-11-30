#!/usr/bin/env python3
"""
광역정치 2027 — 14권역 SVG 지도 생성기

입력: 통계청(KOSTAT) 2013 시도 경계 GeoJSON (southkorea/southkorea-maps)
  https://raw.githubusercontent.com/southkorea/southkorea-maps/master/kostat/2013/json/skorea_provinces_geo.json
출력: gwangyeok-2027-web/src/data/mapPaths.ts

시도 17개를 게임의 14권역으로 묶고(대구·광주·대전·울산은 인접 도에 합침, 울릉은 인셋),
등장방형 투영 + Douglas–Peucker 단순화로 실제 한반도 실루엣을 만든다.
"""
import json
import os
import math
import sys

SRC = sys.argv[1] if len(sys.argv) > 1 else 'sk_prov_full.json'
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), '../src/data/mapPaths.ts')

# 시도 → 권역
PROVINCE_TO_REGION = {
    '서울특별시': 'seoul',
    '부산광역시': 'busan',
    '인천광역시': 'incheon',
    '세종특별자치시': 'sejong',
    '경기도': 'gyeonggi',
    '강원도': 'gangwon',
    '충청북도': 'chungbuk',
    '충청남도': 'chungnam',
    '대전광역시': 'chungnam',
    '전라북도': 'jeonbuk',
    '전라남도': 'jeonnam',
    '광주광역시': 'jeonnam',
    '경상북도': 'gyeongbuk',
    '대구광역시': 'gyeongbuk',
    '경상남도': 'gyeongnam',
    '울산광역시': 'gyeongnam',
    '제주특별자치도': 'jeju',
}
REGION_ORDER = [
    'gyeonggi', 'gangwon', 'incheon', 'seoul', 'chungnam', 'chungbuk', 'sejong',
    'gyeongbuk', 'jeonbuk', 'gyeongnam', 'busan', 'jeonnam', 'jeju', 'ulleung',
]

LON0, LAT0 = 125.7, 36.0
KX = math.cos(math.radians(36.0))  # 경도 축소(등장방형)
VIEW_W, VIEW_H = 620.0, 800.0
PAD = 26.0

# 유지할 섬 최소 면적(deg^2) — 작은 부속섬은 지도가 지저분해져 제거
MIN_ISLAND_AREA = 0.0022
# 울릉/독도 분리 기준 경도
ULLEUNG_LON = 130.0


def project(lon, lat):
    return ((lon - LON0) * KX, (LAT0 - lat))


def ring_area(ring):
    s = 0.0
    for i in range(len(ring) - 1):
        x1, y1 = ring[i]
        x2, y2 = ring[i + 1]
        s += x1 * y2 - x2 * y1
    return abs(s) / 2


def simplify(points, tol):
    """Douglas–Peucker (반복 구현). points: [(x,y), ...] 닫힌 링(첫점==끝점)."""
    if len(points) <= 4:
        return points
    keep = [False] * len(points)
    keep[0] = keep[-1] = True
    stack = [(0, len(points) - 1)]
    while stack:
        a, b = stack.pop()
        if b <= a + 1:
            continue
        ax, ay = points[a]
        bx, by = points[b]
        dx, dy = bx - ax, by - ay
        norm = math.hypot(dx, dy)
        best_i, best_d = -1, -1.0
        for i in range(a + 1, b):
            px, py = points[i]
            if norm == 0:
                d = math.hypot(px - ax, py - ay)
            else:
                d = abs(dy * px - dx * py + bx * ay - by * ax) / norm
            if d > best_d:
                best_i, best_d = i, d
        if best_d > tol:
            keep[best_i] = True
            stack.append((a, best_i))
            stack.append((best_i, b))
    return [p for i, p in enumerate(points) if keep[i]]


def load_rings():
    data = json.load(open(SRC))
    rings = []  # (regionId, [(lon,lat)...])
    for f in data['features']:
        name = f['properties']['name']
        region = PROVINCE_TO_REGION[name]
        geom = f['geometry']
        polys = geom['coordinates'] if geom['type'] == 'MultiPolygon' else [geom['coordinates']]
        for poly in polys:
            outer = poly[0]
            a = ring_area(outer)
            lons = [c[0] for c in outer]
            if max(lons) > ULLEUNG_LON:
                rings.append(('ulleung', outer))
                continue
            if a < MIN_ISLAND_AREA:
                continue
            rings.append((region, outer))
    return rings


def point_in_ring(pt, ring):
    x, y = pt
    inside = False
    j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i]
        xj, yj = ring[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi + 1e-12) + xi:
            inside = not inside
        j = i
    return inside


def dist_to_edge(pt, ring):
    x, y = pt
    best = 1e9
    for i in range(len(ring) - 1):
        ax, ay = ring[i]
        bx, by = ring[i + 1]
        dx, dy = bx - ax, by - ay
        L = dx * dx + dy * dy
        t = 0.0 if L == 0 else max(0.0, min(1.0, ((x - ax) * dx + (y - ay) * dy) / L))
        d = math.hypot(x - (ax + t * dx), y - (ay + t * dy))
        if d < best:
            best = d
    return best


def pole_of_inaccessibility(ring, samples=48):
    xs = [p[0] for p in ring]
    ys = [p[1] for p in ring]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    best, best_d = ((x0 + x1) / 2, (y0 + y1) / 2), -1.0
    for i in range(samples):
        for j in range(samples):
            x = x0 + (x1 - x0) * (i + 0.5) / samples
            y = y0 + (y1 - y0) * (j + 0.5) / samples
            if not point_in_ring((x, y), ring):
                continue
            d = dist_to_edge((x, y), ring)
            if d > best_d:
                best, best_d = (x, y), d
    return best


def fmt(v):
    return f'{round(v, 1):.1f}'.rstrip('0').rstrip('.')


def main():
    rings = load_rings()

    all_pts = [p for rid, r in rings if rid != 'ulleung' for p in r]
    lons = [p[0] for p in all_pts]
    lats = [p[1] for p in all_pts]
    minx, maxx = min(lons), max(lons)
    miny, maxy = min(lats), max(lats)
    px0, py0 = project(minx, maxy)  # 좌상단
    px1, py1 = project(maxx, miny)  # 우하단
    w, h = px1 - px0, py1 - py0
    scale = min((VIEW_W - PAD * 2) / w, (VIEW_H - PAD * 2) / h)
    offx = (VIEW_W - w * scale) / 2 - px0 * scale
    offy = (VIEW_H - h * scale) / 2 - py0 * scale

    def to_svg(lon, lat):
        x, y = project(lon, lat)
        return (x * scale + offx, y * scale + offy)

    # 단순화 허용 오차(px)
    tol = 0.55
    shapes = {}
    for rid, ring in rings:
        if rid == 'ulleung':
            continue
        pts = [to_svg(lon, lat) for lon, lat in ring]
        simp = simplify(pts, tol)
        if len(simp) < 4:
            continue
        shapes.setdefault(rid, []).append(simp)

    # 라벨 앵커 (가장 큰 링의 최대 내접점)
    anchors = {}
    for rid, polys in shapes.items():
        big = max(polys, key=lambda r: ring_area(r))
        anchors[rid] = pole_of_inaccessibility(big)

    # 울릉·독도: 인셋 박스에 별도 투영
    ul = [r for rid, r in rings if rid == 'ulleung']
    big_ul = max(ul, key=ring_area)
    ul_pts = [project(lon, lat) for lon, lat in big_ul]
    ux0 = min(p[0] for p in ul_pts); ux1 = max(p[0] for p in ul_pts)
    uy0 = min(p[1] for p in ul_pts); uy1 = max(p[1] for p in ul_pts)
    box = {'x': 452.0, 'y': 588.0, 'w': 156.0, 'h': 122.0}
    inner = 22.0
    us = min((box['w'] - inner * 2) / (ux1 - ux0), (box['h'] - inner * 2) / (uy1 - uy0))
    uox = box['x'] + (box['w'] - (ux1 - ux0) * us) / 2 - ux0 * us
    uoy = box['y'] + (box['h'] - (uy1 - uy0) * us) / 2 - uy0 * us
    ul_svg = [(x * us + uox, y * us + uoy) for x, y in ul_pts]
    ul_simpl = simplify(ul_svg, 0.4)

    def path_of(polys):
        parts = []
        for ring in polys:
            parts.append('M' + ' L'.join(f'{fmt(x)},{fmt(y)}' for x, y in ring) + ' Z')
        return ''.join(parts)

    # 라벨 절대 좌표 (앵커에서 손보정). 작은 권역은 배지 + 지시선을 쓴다.
    label_abs = {
        'gyeonggi': (336, 206),
        'gangwon': (452, 158),
        'incheon': (232, 132),
        'seoul': (346, 146),
        'chungnam': (268, 316),
        'chungbuk': (390, 268),
        'sejong': (338, 352),
        'gyeongbuk': (504, 324),
        'jeonbuk': (314, 428),
        'gyeongnam': (438, 482),
        'busan': (584, 500),
        'jeonnam': (286, 534),
        'jeju': (247, 752),
    }
    small = {'seoul', 'incheon', 'sejong', 'busan'}

    out = []
    out.append('// 14개 권역 SVG 지도 좌표 — 통계청(KOSTAT) 2013 시도 경계를 14권역으로 묶어')
    out.append('// 등장방형 투영 + Douglas–Peucker 단순화한 실제 한반도 실루엣. (viewBox 0 0 620 800)')
    out.append('// 생성기: scripts/gen-map.py')
    out.append('export interface MapShape {')
    out.append('  id: string;')
    out.append('  path: string;')
    out.append('  labelX: number;')
    out.append('  labelY: number;')
    out.append('  labelSize?: number;')
    out.append('  /** 지도에서 작아서 라벨을 배지로 표시 */')
    out.append('  small?: boolean;')
    out.append('  /** 배지 지시선이 가리키는 실제 위치 */')
    out.append('  anchorX?: number;')
    out.append('  anchorY?: number;')
    out.append('}')
    out.append('')
    out.append('export const MAP_SHAPES: MapShape[] = [')
    for rid in REGION_ORDER:
        if rid == 'ulleung':
            cx = box['x'] + box['w'] / 2
            iy = sum(p[1] for p in ul_simpl) / len(ul_simpl)
            cy = box['y'] + box['h'] - 12
            out.append('  {')
            out.append("    id: 'ulleung',")
            out.append(f"    path: '{path_of([ul_simpl])}',")
            out.append(f'    labelX: {fmt(cx)},')
            out.append(f'    labelY: {fmt(cy)},')
            out.append('    labelSize: 13,')
            out.append('    small: true,')
            out.append(f'    anchorX: {fmt(cx)},')
            out.append(f'    anchorY: {fmt(iy)},')
            out.append('  },')
            continue
        polys = shapes[rid]
        for p in polys:
            p.append(p[0])
        ax, ay = anchors[rid]
        lx, ly = label_abs.get(rid, (ax, ay))
        out.append('  {')
        out.append(f"    id: '{rid}',")
        out.append(f"    path: '{path_of(polys)}',")
        out.append(f'    labelX: {fmt(lx)},')
        out.append(f'    labelY: {fmt(ly)},')
        if rid in small:
            out.append('    labelSize: 12,')
            out.append('    small: true,')
            out.append(f'    anchorX: {fmt(ax)},')
            out.append(f'    anchorY: {fmt(ay)},')
        out.append('  },')
    out.append('];')
    out.append('')
    out.append(f"export const ULLEUNG_INSET = {{ x: {fmt(box['x'])}, y: {fmt(box['y'])}, w: {fmt(box['w'])}, h: {fmt(box['h'])} }};")
    out.append('')

    open(OUT, 'w').write('\n'.join(out))
    print('wrote', OUT)
    print('rings kept', sum(len(v) for v in shapes.values()), 'points',
          sum(len(p) for v in shapes.values() for p in v))
    for rid in REGION_ORDER:
        if rid == 'ulleung':
            continue
        ax, ay = anchors[rid]
        print(f'  {rid:10s} anchor=({ax:6.1f},{ay:6.1f}) polys={len(shapes[rid])} pts={sum(len(p) for p in shapes[rid])}')
    print('  ulleung inset', box, 'pts', len(ul_simpl))


if __name__ == '__main__':
    main()
