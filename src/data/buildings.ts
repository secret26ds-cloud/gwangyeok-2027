import type { BuildingDef, BuildingCategory, EffectBlock, Requirement } from '../sim/types';

function b(
  id: string,
  name: string,
  category: BuildingCategory,
  cost: number,
  upkeep: number,
  days: number,
  slots: number,
  effect: EffectBlock,
  desc: string,
  req?: Requirement,
  extra?: Partial<BuildingDef>,
): BuildingDef {
  return { id, name, category, cost, upkeep, days, slots, effect, desc, req, ...extra };
}

// 기획서 6.2 건물 카탈로그 — 68종
export const BUILDING_DEFS: BuildingDef[] = [
  // ── 산업 (A) 14종 ─────────────────────────────────────────
  b('A01', '스타트업 캠퍼스', 'industry', 90, 1.4, 120, 2, { economy: 2, humanCapital: 3, approval: 0.35 }, '청년 창업 인큐베이터. 인적자본과 청년 지지가 오른다.', { telecom: 3, edu: 3 }),
  b('A02', '스마트팩토리', 'industry', 140, 2.0, 150, 2, { economy: 3, jobs: 1.2, env: -1 }, '자동화 공장. 고용과 경제를 끌어올린다.', { power: 3 }),
  b('A03', '산업단지(일반)', 'industry', 180, 2.2, 210, 3, { economy: 4, jobs: 2.0, env: -4 }, '세수와 일자리의 근간. 대신 환경이 상한다.', { road: 3 }),
  b('A04', '첨단산업단지', 'industry', 320, 4.0, 270, 4, { economy: 7, humanCapital: 2, env: -3, jobs: 1.0 }, '반도체·이차전지 벨트. 대형 투자.', { road: 4, power: 4, telecom: 4 }),
  b('A05', 'R&D 센터', 'industry', 200, 2.6, 180, 2, { economy: 3, humanCapital: 5 }, '기업유치 점수를 올리는 연구 거점.', { edu: 4 }),
  b('A06', '데이터센터', 'industry', 260, 5.5, 200, 2, { economy: 4, power: 2, env: -3 }, 'AI 붐의 수혜지. 전력을 많이 먹는다.', { power: 5, telecom: 5 }),
  b('A07', '물류센터', 'industry', 110, 1.2, 90, 2, { economy: 2, logistics: 8 }, '물류 효율을 끌어올려 물가를 낮춘다.', { road: 4 }),
  b('A08', '물류 허브 터미널', 'industry', 380, 3.8, 300, 4, { logistics: 20, economy: 4 }, '인접 권역과의 거리를 -1로 만드는 물류 심장.', { road: 5, rail: 4 }),
  b('A09', '농업단지', 'industry', 60, 0.6, 60, 3, { economy: 1, env: 2, approval: 0.3 }, '농림어업 지지와 환경을 함께 챙긴다.'),
  b('A10', '수산단지', 'industry', 55, 0.5, 60, 2, { economy: 1 }, '수산 수입 +0.8억/월.', { port: 2 }, { utility: 0.8 }),
  b('A11', '바이오 클러스터', 'industry', 340, 4.2, 300, 4, { economy: 6, humanCapital: 4, medical: 2 }, '오송·오창형 바이오 벨트.', { edu: 4, power: 3 }),
  b('A12', '문화콘텐츠 스튜디오', 'industry', 150, 1.8, 140, 2, { economy: 3, tourism: 6, approval: 0.4 }, '영화·웹툰 스튜디오. 관광과 청년 지지 상승.', { telecom: 3 }),
  b('A13', '반도체 팹(민관 합작)', 'industry', 900, 12.0, 540, 6, { economy: 15, logistics: 10, env: -8, jobs: 2.0 }, '경제 +15의 대형 카드. 환경은 각오해야 한다.', { power: 5, water: 5, road: 4 }),
  b('A14', '재활용 산업단지', 'industry', 120, 1.6, 120, 2, { env: 4, economy: 1 }, '순환경제. 환경을 회복시킨다.'),

  // ── 주거 (B) 7종 ──────────────────────────────────────────
  b('B01', '아파트 단지', 'housing', 120, 1.1, 180, 3, { housing: 18, env: -1 }, '주거수용 +18만. 인구 유입의 기본.', { road: 3, water: 3 }),
  b('B02', '고밀 주거단지', 'housing', 240, 2.4, 240, 4, { housing: 40, chaos: 2, env: -3 }, '주거 +40만, 대신 혼잡이 늘어난다.', { road: 4, water: 4 }),
  b('B03', '저층 주거지', 'housing', 70, 0.7, 120, 2, { housing: 7, env: 1, happiness: 1 }, '작지만 삶의 질이 좋은 주거.'),
  b('B04', '청년 임대주택', 'housing', 85, 1.3, 150, 2, { housing: 10, approval: 0.5 }, '청년 지지 +2.5. 재정 부담이 조금 있다.', { road: 3 }),
  b('B05', '고급 주택단지', 'housing', 180, 2.0, 180, 3, { housing: 8, economy: 2 }, '세수 +4%. 형평 지지는 조금 잃는다.', { env: 4 }),
  b('B06', '기숙사·생활관', 'housing', 45, 0.5, 90, 1, { housing: 3, approval: 0.2 }, '주거 +3만. 저렴한 주거 확충.', { edu: 3 }),
  b('B07', '신도시 블록', 'housing', 420, 4.0, 360, 6, { housing: 55, chaos: 2, env: -4 }, '주거 +55만. 대규모 택지 개발.', { road: 4, rail: 3, water: 4 }),

  // ── 교통·물류 (C) 9종 ─────────────────────────────────────
  b('C01', '간선도로 확장', 'transport', 130, 0.9, 150, 2, { chaos: -3, logistics: 4, infra: { road: 1 } }, '도로 등급 +1, 혼잡 -3.'),
  b('C02', '도시철도 역', 'transport', 260, 2.2, 240, 2, { economy: 1, housing: 0, infra: { rail: 1 } }, '철도 +1. 주거 매력이 오르고 소음 민원도 생긴다.', { road: 3 }),
  b('C03', '경전철·트램', 'transport', 300, 2.6, 300, 3, { env: 2, chaos: -5, infra: { rail: 1 } }, '친환경 교통. 혼잡 -5.'),
  b('C04', '고속철도역', 'transport', 450, 3.4, 360, 3, { tourism: 8, economy: 3, infra: { rail: 2 } }, '철도 +2, 관광 +8. 인구 유입 효과.', { rail: 3 }),
  b('C05', '항만 터미널', 'transport', 480, 4.2, 360, 4, { logistics: 15, economy: 2, infra: { port: 1 } }, '항만 +1, 무역수입 +6억/월.', { port: 3 }, { utility: 6 }),
  b('C06', '공항 확장', 'transport', 620, 6.0, 420, 4, { tourism: 10, economy: 2, infra: { air: 1 } }, '공항 +1, 관광 +10, 국제교역 +8%.', { air: 3 }, { utility: 4 }),
  b('C07', '버스 기지', 'transport', 40, 0.4, 60, 1, { chaos: -1, happiness: 0.5 }, '저렴한 교통 개선.'),
  b('C08', '스마트 교통관제', 'transport', 90, 0.8, 90, 1, { chaos: -4, disaster: 2, safety: 1 }, '혼잡 -4, 재난대응 +2.', { telecom: 4 }),
  b('C09', '물류 배송 거점', 'transport', 70, 0.7, 70, 1, { logistics: 5 }, '물류 +5, 물가 -0.1.', { road: 3 }),

  // ── 치안·행정 (D) 8종 ─────────────────────────────────────
  b('D01', '파출소', 'security', 30, 0.35, 60, 1, { safety: 2 }, '치안 +2. 가장 저렴한 치안 투자.'),
  b('D02', '경찰서', 'security', 95, 1.0, 120, 2, { safety: 5, chaos: -1 }, '치안 +5.'),
  b('D03', '소방서', 'security', 85, 0.9, 120, 2, { disaster: 3, safety: 1 }, '재난대응 +3.'),
  b('D04', '스마트 치안센터', 'security', 60, 0.9, 90, 1, { safety: 3 }, 'CCTV·관제. 프라이버시 지지는 조금 잃는다.', { telecom: 4 }),
  b('D05', '시청·도청', 'security', 120, 1.2, 180, 3, { chaos: -2, politicalCapital: 0.2 }, '행정 +3, 정치자본 +0.2/월. 기본 보유 시설.'),
  b('D06', '재난대응센터', 'security', 130, 1.4, 150, 2, { disaster: 6 }, '재난 피해 -20%.', { telecom: 3 }),
  b('D07', '법원·검찰', 'security', 100, 1.1, 180, 2, { chaos: -2, corruptionPerYear: -1.5 }, '부패 -1.5/년.'),
  b('D08', '감사관', 'security', 70, 0.8, 120, 1, { corruptionPerYear: -2.5, approval: 0.2, politicalCapital: -0.1 }, '부패 -2.5/년. 청렴의 핵심.'),

  // ── 복지·문화 (E) 12종 ────────────────────────────────────
  b('E01', '보건소', 'welfare', 45, 0.5, 90, 1, { medical: 2, happiness: 0.5 }, '의료 +2.'),
  b('E02', '종합병원', 'welfare', 220, 2.4, 240, 3, { medical: 6, happiness: 3 }, '의료 +6. 인구 유입.', { medical: 3 }),
  b('E03', '대학병원', 'welfare', 420, 4.4, 420, 4, { medical: 10, economy: 2, tourism: 3, humanCapital: 3 }, '최상급 의료. 인적자본 +3.', { medical: 4, edu: 4 }),
  b('E04', '초등학교', 'welfare', 55, 0.7, 120, 2, { edu: 2, happiness: 0.6 }, '교육 +2. 청년 가구 유입.'),
  b('E05', '고등학교', 'welfare', 80, 1.0, 150, 2, { edu: 3, approval: 0.25 }, '교육 +3.', { edu: 2 }),
  b('E06', '대학 캠퍼스', 'welfare', 320, 3.2, 360, 4, { edu: 6, humanCapital: 5, economy: 2, approval: 0.4 }, '교육 +6, 인적자본 +5.', { edu: 3 }),
  b('E07', '도서관', 'welfare', 35, 0.4, 90, 1, { edu: 2, happiness: 1, culture: 1 }, '교육·문화 소폭 상승.'),
  b('E08', '체육관·구민회관', 'welfare', 50, 0.6, 120, 1, { happiness: 2, culture: 2 }, '행복 +2, 문화 +2.'),
  b('E09', '공연장·아트센터', 'welfare', 160, 1.8, 240, 2, { culture: 6, tourism: 4, approval: 0.3 }, '문화 +6, 관광 +4.', { culture: 3 }),
  b('E10', '박물관·미술관', 'welfare', 120, 1.3, 210, 2, { culture: 5, tourism: 5, edu: 1 }, '문화 +5, 관광 +5.'),
  b('E11', '노인복지관', 'welfare', 45, 0.6, 90, 1, { welfare: 3, happiness: 1 }, '복지 +3. 고령 지지 상승.'),
  b('E12', '보육원·어린이집', 'welfare', 35, 0.5, 80, 1, { welfare: 2, happiness: 0.5 }, '복지 +2. 청년 지지 상승.'),

  // ── 관광·환경 (F) 11종 ────────────────────────────────────
  b('F01', '관광안내소', 'tourism', 25, 0.25, 60, 1, { tourism: 2 }, '관광 +2, 관광수입 +0.3억/월.', undefined, { tourismIncome: 0.3 }),
  b('F02', '호텔', 'tourism', 180, 1.9, 240, 2, { tourism: 6, economy: 1 }, '관광 +6, 관광수입 +2.0억/월.', { tourism: 3 }, { tourismIncome: 2.0 }),
  b('F03', '리조트', 'tourism', 320, 3.0, 300, 4, { tourism: 10, economy: 2, env: -2 }, '관광 +10, 수입 +4.5억/월.', { tourism: 4, env: 3 }, { tourismIncome: 4.5 }),
  b('F04', '해수욕장 정비', 'tourism', 90, 0.8, 120, 2, { tourism: 5, env: 2 }, '여름 관광수입 +1.5억/월.', { port: 2 }, { tourismIncome: 1.5 }),
  b('F05', '국립공원·수목원', 'tourism', 110, 1.0, 180, 3, { env: 5, tourism: 4 }, '환경 +5, 관광 +4.', { env: 3 }),
  b('F06', '도시공원', 'tourism', 35, 0.35, 90, 1, { env: 2, happiness: 2, chaos: -1 }, '환경·행복 소폭 상승.'),
  b('F07', '폐수처리장', 'tourism', 150, 1.6, 180, 2, { env: 7 }, '환경 +7. 혐오시설 반발이 있다.', { water: 3 }),
  b('F08', '대기정화시설', 'tourism', 180, 2.0, 210, 2, { env: 6 }, '미세먼지 피해 -30%.', { power: 3 }),
  b('F09', '해양보호구역', 'tourism', 80, 0.6, 150, 2, { env: 6, tourism: 2 }, '환경 +6, 어획량은 줄어든다.', { port: 1 }),
  b('F10', '컨벤션센터', 'tourism', 380, 3.6, 330, 4, { tourism: 12, economy: 3 }, '관광 +12. 국제행사 유치.', { road: 4, tourism: 4 }),
  b('F11', '랜드마크 타워', 'tourism', 500, 3.0, 420, 3, { tourism: 15, economy: 3 }, '관광 +15, 인지도 +5.', { road: 4 }),

  // ── 에너지 (G) 7종 ────────────────────────────────────────
  b('G01', '화력발전소', 'energy', 320, 4.0, 300, 4, { economy: 2, env: -9, infra: { power: 2 } }, '전력 +2, 환경 -9.', { port: 2 }),
  b('G02', '원자력발전소', 'energy', 1100, 7.0, 600, 6, { economy: 3, env: -2, infra: { power: 5 } }, '전력 +5. 주민 반발 이벤트 30%.', { water: 5 }),
  b('G03', '태양광 단지', 'energy', 130, 1.2, 120, 3, { env: 1, infra: { power: 1 } }, '전력 +1, 환경 +1.'),
  b('G04', '풍력 단지', 'energy', 260, 2.4, 210, 4, { env: 2, tourism: -2, infra: { power: 2 } }, '전력 +2, 소음 민원.', { env: 3 }),
  b('G05', '수소·충전 단지', 'energy', 180, 2.0, 180, 2, { economy: 1, env: 2, infra: { power: 1 } }, '미래산업 브랜드.', { power: 3 }),
  b('G06', 'ESS·스마트그리드', 'energy', 140, 1.5, 150, 1, { disaster: 3, infra: { power: 1 } }, '정전 피해 -50%.', { telecom: 4 }),
  b('G07', '열병합 발전', 'energy', 280, 3.4, 270, 3, { env: -4, happiness: 0.5, infra: { power: 2 } }, '전력 +2, 난방 공급.', { road: 3 }),
];

export const BUILDING_BY_ID: Record<string, BuildingDef> = Object.fromEntries(
  BUILDING_DEFS.map((x) => [x.id, x]),
);

export const CATEGORY_META: { id: BuildingCategory; name: string; icon: string; color: string }[] = [
  { id: 'industry', name: '산업', icon: '🏭', color: 'text-amber-300' },
  { id: 'housing', name: '주거', icon: '🏘️', color: 'text-sky-300' },
  { id: 'transport', name: '교통·물류', icon: '🚉', color: 'text-cyan-300' },
  { id: 'security', name: '치안·행정', icon: '🛡️', color: 'text-indigo-300' },
  { id: 'welfare', name: '복지·문화', icon: '🎓', color: 'text-pink-300' },
  { id: 'tourism', name: '관광·환경', icon: '🏞️', color: 'text-emerald-300' },
  { id: 'energy', name: '에너지', icon: '⚡', color: 'text-yellow-300' },
];

/** 기획서 6.4 시너지 */
export const SYNERGIES: { id: string; name: string; need: Record<string, number>; effect: EffectBlock; desc: string }[] = [
  { id: 'industry', name: '산업 클러스터', need: { A03: 3 }, effect: { economy: 2, logistics: 5 }, desc: '산업단지 3개 이상: 경제 +2, 물류 +5' },
  { id: 'research', name: '연구 삼각', need: { A05: 1, E06: 1, A01: 1 }, effect: { humanCapital: 4, economy: 2 }, desc: 'R&D + 대학 + 스타트업: 인적자본 +4' },
  { id: 'tour', name: '관광 벨트', need: { F02: 1, F03: 1, F10: 1 }, effect: { tourism: 6, economy: 1 }, desc: '호텔 + 리조트 + 컨벤션: 관광 +6' },
  { id: 'safe', name: '안전 도시', need: { D02: 2, D03: 1, D06: 1 }, effect: { safety: 3, disaster: 2 }, desc: '경찰서 2 + 소방서 + 재난센터: 치안 +3' },
  { id: 'green', name: '그린 시티', need: { F06: 3, F07: 1, F08: 1 }, effect: { env: 5, happiness: 2 }, desc: '공원 3 + 폐수 + 대기: 환경 +5' },
  { id: 'energy', name: '에너지 자립', need: { G03: 1, G06: 1 }, effect: { economy: 1, env: 1 }, desc: '발전 + ESS: 전력 안정' },
  { id: 'home', name: '주거 안정', need: { B01: 3, E04: 2 }, effect: { happiness: 2, chaos: -2 }, desc: '아파트 3 + 학교 2: 혼란 -2' },
];
