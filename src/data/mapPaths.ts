// 14개 권역 SVG 지도 좌표 (viewBox 0 0 620 800)
// 실제 행정 경계를 단순화한 게임용 도형.
export interface MapShape {
  id: string;
  path: string;
  labelX: number;
  labelY: number;
  labelSize?: number;
  small?: boolean;
}

export const MAP_SHAPES: MapShape[] = [
  {
    id: 'gyeonggi',
    path: 'M118,72 L246,60 L262,112 L252,168 L238,208 L196,226 L152,216 L120,186 L104,128 Z',
    labelX: 150,
    labelY: 112,
  },
  {
    id: 'gangwon',
    path: 'M266,58 L356,52 L400,104 L410,166 L384,224 L330,244 L284,222 L266,158 Z',
    labelX: 330,
    labelY: 142,
  },
  {
    id: 'incheon',
    path: 'M102,148 L158,140 L170,186 L140,212 L102,198 Z',
    labelX: 128,
    labelY: 180,
    labelSize: 10,
    small: true,
  },
  {
    id: 'seoul',
    path: 'M180,140 L228,134 L238,172 L220,200 L182,198 L170,166 Z',
    labelX: 204,
    labelY: 172,
    labelSize: 10,
    small: true,
  },
  {
    id: 'chungnam',
    path: 'M118,222 L196,232 L234,240 L246,276 L236,320 L196,344 L146,336 L114,296 Z',
    labelX: 168,
    labelY: 290,
  },
  {
    id: 'chungbuk',
    path: 'M258,232 L332,230 L354,270 L344,318 L296,334 L258,308 L248,268 Z',
    labelX: 302,
    labelY: 286,
  },
  {
    id: 'sejong',
    path: 'M190,250 L236,246 L240,282 L204,296 L184,276 Z',
    labelX: 212,
    labelY: 274,
    labelSize: 9,
    small: true,
  },
  {
    id: 'gyeongbuk',
    path: 'M356,232 L448,226 L480,268 L486,332 L458,382 L400,392 L356,360 L344,314 L354,270 Z',
    labelX: 418,
    labelY: 305,
  },
  {
    id: 'jeonbuk',
    path: 'M132,344 L196,348 L238,352 L252,392 L236,430 L192,446 L148,430 L124,392 Z',
    labelX: 188,
    labelY: 396,
  },
  {
    id: 'gyeongnam',
    path: 'M258,398 L330,382 L392,392 L414,432 L400,478 L352,500 L300,492 L266,458 Z',
    labelX: 326,
    labelY: 442,
  },
  {
    id: 'busan',
    path: 'M400,470 L440,464 L450,496 L428,516 L398,504 Z',
    labelX: 424,
    labelY: 492,
    labelSize: 10,
    small: true,
  },
  {
    id: 'jeonnam',
    path: 'M118,452 L192,452 L244,448 L272,470 L268,510 L230,556 L176,568 L134,540 L108,494 Z',
    labelX: 186,
    labelY: 506,
  },
  {
    id: 'jeju',
    path: 'M232,660 L300,652 L326,678 L312,706 L256,712 L222,690 Z',
    labelX: 274,
    labelY: 684,
  },
  {
    id: 'ulleung',
    path: 'M496,150 L524,142 L540,164 L526,186 L500,180 Z',
    labelX: 518,
    labelY: 168,
    labelSize: 9,
    small: true,
  },
];

export const ULLEUNG_INSET = { x: 466, y: 122, w: 128, h: 92 };
