import type { PolicyDef } from '../sim/types';

// 기획서 7.3 통치 정책 카드 + 7.3.7 대통령 전용 카드
export const POLICY_DEFS: PolicyDef[] = [
  // ── 조세·재정 ────────────────────────────────────────────
  {
    id: 'P01', name: '지방세 인하', category: 'tax', pc: 5, cooldown: 360, days: 180,
    approval: 1.2, perMonth: { economy: 0.3 },
    side: '월세입 -13% (자영업 +2.0)', desc: '세율계수 -0.15. 지지율 +1.2%p를 얻고 세수를 내준다.',
  },
  {
    id: 'P02', name: '지방세 인상', category: 'tax', pc: 4, cooldown: 360, days: 180,
    approval: -1.8, chaos: 2,
    side: '지지율 -1.8%p, 혼란 +2 (자영업 -2.5)', desc: '세율계수 +0.15. 월세입 +13%.',
  },
  {
    id: 'P03', name: '법인세 감면', category: 'tax', pc: 6, cooldown: 480, days: 240,
    perMonth: { economy: 0.25 }, approval: 0.2,
    side: '월세입 -9%, 기업유치 성공률 +15%', desc: '기업을 부르는 감세. 세수를 내준다.',
  },
  {
    id: 'P04', name: '법인세 인상', category: 'tax', pc: 6, cooldown: 480, days: 240,
    side: '월세입 +11%, 기업 이탈 확률 +12%', desc: '세수를 늘리지만 기업이 떠난다.',
  },
  {
    id: 'P05', name: '예비비 긴급 집행', category: 'tax', pc: 3, cooldown: 180,
    cost: 0, cash: 40, instant: { chaos: -2 },
    side: '부채 +40억, 감사 리스크 +3%', desc: '현금 +40억. 응급 처치용.',
  },
  {
    id: 'P06', name: '지방채 발행', category: 'tax', pc: 3, cooldown: 240,
    cash: 150, side: '부채 +150억, 이자 +0.6억/월', desc: '현금 +150억을 당겨 쓴다.',
  },

  // ── 복지·주거 ───────────────────────────────────────────
  {
    id: 'P07', name: '복지 확대', category: 'welfare', pc: 7, cooldown: 360, days: 360,
    monthlyCost: 25, instant: { happiness: 4 }, approval: 1.5, perMonth: { happiness: 0.15 },
    side: '재정 -25억/월, 자영업 -1.5', desc: '행복 +4. 고령·노동자 지지가 오른다.',
  },
  {
    id: 'P08', name: '복지 축소', category: 'welfare', pc: 5, cooldown: 480,
    monthlyCost: -20, instant: { happiness: -5, chaos: 3 }, approval: -1.5,
    side: '행복 -5, 고령 -4.0, 혼란 +3', desc: '재정 +20억/월. 정치적 비용이 크다.',
  },
  {
    id: 'P09', name: '청년 주거 지원', category: 'welfare', pc: 6, cooldown: 300,
    cost: 30, instant: { housing: 5 }, approval: 0.8,
    side: '재정 -30억, 자영업 -1.0', desc: '주거수용 +5만. 청년 지지 +4.0.',
  },
  {
    id: 'P10', name: '기본소득 실험', category: 'welfare', pc: 8, cooldown: 720, days: 360,
    monthlyCost: 45, instant: { happiness: 5, chaos: -4 }, approval: 1.0,
    side: '재정 -45억/월, 노동 참여 -1%', desc: '행복 +5, 혼란 -4. 재정 부담이 크다.',
  },
  {
    id: 'P11', name: '의료 보장 확대', category: 'welfare', pc: 6, cooldown: 480, days: 360,
    monthlyCost: 20, instant: { medical: 4, happiness: 3 }, approval: 0.6,
    side: '재정 -20억/월', desc: '의료 +4, 행복 +3.',
  },
  {
    id: 'P12', name: '노인 일자리', category: 'welfare', pc: 5, cooldown: 360, days: 240,
    monthlyCost: 15, approval: 0.7, instant: { happiness: 0.5 },
    side: '재정 -15억/월 (고령 +3.5)', desc: '고령층 지지가 오른다.',
  },

  // ── 산업·노동 ───────────────────────────────────────────
  {
    id: 'P13', name: '규제 완화(기업)', category: 'industry', pc: 6, cooldown: 360, days: 240,
    perMonth: { economy: 0.3 }, approval: 0.2,
    side: '환경 -4, 노동자 -1.5, 건설비 -10%', desc: '기업유치 +12%, 경제 상승.',
  },
  {
    id: 'P14', name: '산업 보조금', category: 'industry', pc: 7, cooldown: 300, cost: 60,
    instant: { economy: 3 }, side: '재정 -60억, 형평 -1.0', desc: '산업단지 생산 +25%.',
  },
  {
    id: 'P15', name: '스타트업 지원', category: 'industry', pc: 5, cooldown: 240, cost: 25,
    instant: { economy: 2 }, approval: 0.5, side: '재정 -25억', desc: '경제 +2, 청년 지지 +2.0.',
  },
  {
    id: 'P16', name: '노동 유연화', category: 'industry', pc: 6, cooldown: 480, days: 240,
    perMonth: { economy: 0.25 }, side: '노동자 -3.5, 파업 확률 +15%, 혼란 +3', desc: '기업유치 +14%.',
  },
  {
    id: 'P17', name: '최저임금 인상', category: 'industry', pc: 6, cooldown: 360,
    instant: { happiness: 2 }, approval: 0.4,
    side: '자영업 -3.0, 실업 +0.3%p', desc: '노동자 +3.5, 행복 +2.',
  },
  {
    id: 'P18', name: '공공일자리', category: 'industry', pc: 5, cooldown: 240, days: 240,
    monthlyCost: 35, instant: { chaos: -3 }, approval: 0.6,
    side: '재정 -35억/월', desc: '실업 -0.8%p, 혼란 -3.',
  },

  // ── 규제·치안·환경 ──────────────────────────────────────
  {
    id: 'P19', name: '치안 강화', category: 'regulation', pc: 5, cooldown: 240, days: 240,
    monthlyCost: 20, instant: { safety: 6, chaos: -4 }, side: '재정 -20억/월, 청년 -0.5', desc: '치안 +6, 혼란 -4.',
  },
  {
    id: 'P20', name: '사법·검찰 개혁', category: 'regulation', pc: 7, cooldown: 720, cost: 10,
    corruption: -8, approval: 1.0, side: '당내 지지 -5', desc: '부패 -8 즉시.',
  },
  {
    id: 'P21', name: '반부패 특별감사', category: 'regulation', pc: 6, cooldown: 360, cost: 15,
    corruption: -12, approval: 2.0, side: '타 정당 부패 -3(반사)', desc: '당 부패 -12. 청렴의 카드.',
  },
  {
    id: 'P22', name: '정보공개 확대', category: 'regulation', pc: 4, cooldown: 480,
    corruption: -4, approval: 0.8, side: '내부 갈등 이벤트 10%', desc: '부패 -4.',
  },
  {
    id: 'P23', name: '환경 규제 강화', category: 'regulation', pc: 6, cooldown: 360, days: 240,
    instant: { env: 4 }, perMonth: { env: 0.35 }, side: '자영업 -2.5, 산업 생산 -8%, 경제 -1', desc: '환경 +8.',
  },
  {
    id: 'P24', name: '개발 규제 완화', category: 'regulation', pc: 5, cooldown: 360,
    instant: { env: -7 }, side: '건설비 -12%, 슬롯 확장비 -25%, 녹색 -2.0', desc: '공기를 줄이고 환경을 판다.',
  },
  {
    id: 'P25', name: '탄소세 도입', category: 'regulation', pc: 7, cooldown: 720,
    instant: { env: 6, economy: -1 }, approval: -0.8, side: '세입 +8억/월, 자영업 -2.0', desc: '환경 +6, 세입 증가.',
  },

  // ── 교통·교육 ───────────────────────────────────────────
  {
    id: 'P26', name: '대중교통 무료', category: 'transport', pc: 6, cooldown: 480, days: 360,
    monthlyCost: 30, instant: { chaos: -6, happiness: 3, env: 2 }, approval: 0.8,
    side: '재정 -30억/월', desc: '혼잡 -6, 행복 +3.',
  },
  {
    id: 'P27', name: '혼잡 통행료', category: 'transport', pc: 5, cooldown: 360,
    instant: { chaos: -5 }, approval: -0.8, side: '세입 +5억/월, 자영업 -1.5', desc: '혼잡 -5, 세입 증가.',
  },
  {
    id: 'P28', name: '교육 투자 확대', category: 'transport', pc: 6, cooldown: 480, days: 360,
    monthlyCost: 25, instant: { edu: 6 }, side: '재정 -25억/월', desc: '교육 +6, 인적자본 +4.',
  },

  // ── 여론·정치 ───────────────────────────────────────────
  {
    id: 'P29', name: '언론 브리핑', category: 'politics', pc: 3, cooldown: 90, cost: 5,
    approval: 0.6, side: '실패 확률 25% → 지지 -0.5', desc: '지지 +0.6, 인지도 +2.',
  },
  {
    id: 'P30', name: '지역 축제', category: 'politics', pc: 4, cooldown: 180, cost: 12, days: 30,
    instant: { tourism: 3, happiness: 1 }, approval: 1.0, side: '재정 -12억, 환경 -1', desc: '지지 +1.0, 관광 +3(30일).',
  },
  {
    id: 'P31', name: '국제 스포츠 유치', category: 'politics', pc: 8, cooldown: 1440, cost: 120, days: 180,
    instant: { tourism: 12, economy: 2 }, approval: 1.5,
    side: '재정 -120억, 시설 유지비 +3억/월', desc: '관광 +12, 인지도 +10.',
  },
  {
    id: 'P32', name: '당 쇄신', category: 'politics', pc: 6, cooldown: 720,
    corruption: -3, approval: 0.5, side: '이념 지지층 -1.0 (당자금 50)', desc: '당내 지지 +10, 부패 -3.',
  },

  // ── 대통령 전용 ─────────────────────────────────────────
  {
    id: 'X01', name: '교부금 재배분', category: 'president', pc: 8, cooldown: 360, presidentialOnly: true, national: true,
    side: '소외 권역 지지 -2.0', desc: '특정 권역 교부금 ±20%.', presidentCorruption: [3, -1],
  },
  {
    id: 'X02', name: '국책 인프라 지정', category: 'president', pc: 10, cooldown: 720, presidentialOnly: true, national: true,
    side: '다른 권역 형평 지지 -1.5', desc: '지정 권역에 대형 시설 무상 건설.', presidentCorruption: [3, -1],
  },
  {
    id: 'X04', name: '규제 기조 변경', category: 'president', pc: 7, cooldown: 360, presidentialOnly: true, days: 240, national: true,
    perMonth: { economy: 0.3 }, side: '업종별 지지 변동', desc: '전국 건설비 -10%.', presidentCorruption: [4, 1],
  },
  {
    id: 'X05', name: '통상 협상', category: 'president', pc: 6, cooldown: 240, presidentialOnly: true, national: true,
    approval: 0.6, side: '농림어업 -2.0', desc: '관세 피해 -50%, 수출 +10%(60일).', presidentCorruption: [-1, 0],
  },
  {
    id: 'X06', name: '환율·에너지 방어', category: 'president', pc: 7, cooldown: 180, cost: 60, presidentialOnly: true, national: true,
    side: '재정 -60억', desc: '유가·환율 충격 -40%(90일).', presidentCorruption: [0, 0],
  },
  {
    id: 'X07', name: '특별사면', category: 'president', pc: 5, cooldown: 720, presidentialOnly: true, national: true,
    instant: { chaos: -5 }, approval: -1.5, corruption: 5,
    side: '지지 -1.5, 사법부 반발', desc: '혼란 -5. 집권당 부패 +5.', presidentCorruption: [5, 2],
  },
  {
    id: 'X08', name: '감사원 특검', category: 'president', pc: 9, cooldown: 360, cost: 20, presidentialOnly: true, national: true,
    corruption: -10, approval: 1.0, side: '정치자본 -3/월(180일)', desc: '모든 정당 부패 -6, 내 당 -10.', presidentCorruption: [-8, -6],
  },
  {
    id: 'X09', name: '전국 순방', category: 'president', pc: 4, cooldown: 120, cost: 15, presidentialOnly: true, national: true,
    approval: 0.8, side: '없음 (대선 준비 핵심)', desc: '전 권역 지지 +0.4, 인지도 +3.', presidentCorruption: [-1, 0],
  },
  {
    id: 'X10', name: '국가 비상사태', category: 'president', pc: 12, cooldown: 1440, presidentialOnly: true, days: 60, national: true,
    instant: { chaos: -20, safety: 10 }, approval: -4.0,
    side: '지지 -4.0, 민주성 지수 -15', desc: '혼란 -20, 치안 +10(60일).', presidentCorruption: [6, 3],
  },
];

export const POLICY_BY_ID: Record<string, PolicyDef> = Object.fromEntries(
  POLICY_DEFS.map((p) => [p.id, p]),
);

/** 매주 1장 + 매월 2장 드로우되는 기본 카드(항상 사용 가능) */
export const BASIC_POLICIES: PolicyDef[] = [
  {
    id: 'B01', name: '기본 연설', category: 'politics', pc: 1, cooldown: 30,
    approval: 0.15, side: '—', desc: '지지 +0.15%p. 언제나 쓸 수 있는 미미한 카드.',
  },
  {
    id: 'B02', name: '현장 방문', category: 'politics', pc: 1, cooldown: 30,
    approval: 0.2, side: '—', desc: '지지 +0.2%p, 인지도 +1.',
  },
  {
    id: 'B03', name: '예비비 집행', category: 'tax', pc: 1, cooldown: 60, cash: 15,
    side: '부채 +15억', desc: '현금 +15억.',
  },
];
