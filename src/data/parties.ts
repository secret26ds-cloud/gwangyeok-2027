import type { NamedIdeology, PartyDef } from '../sim/types';

// 기획서 5.1 정당 목록
export const PARTY_DEFS: PartyDef[] = [
  {
    id: 'minsa',
    name: '민사당',
    short: '민사',
    block: 'progressive',
    axis: { economy: -1, society: -2, environment: 0, security: -1 },
    support: 34,
    funds: 800,
    corruption: 30,
    organization: 78,
    color: '#2563EB',
    trait: '노동·복지·재분배. 수도권·호남 압도',
  },
  {
    id: 'yusu',
    name: '유수당',
    short: '유수',
    block: 'conservative',
    axis: { economy: 2, society: 2, environment: -1, security: 2 },
    support: 33,
    funds: 850,
    corruption: 28,
    organization: 80,
    color: '#DC2626',
    trait: '성장·안보·감세. 영남·강원 압도',
  },
  {
    id: 'youth',
    name: '청년당',
    short: '청년',
    block: 'balanced',
    axis: { economy: -1, society: -1, environment: 1, security: 0 },
    support: 9,
    funds: 180,
    corruption: 18,
    organization: 45,
    color: '#06B6D4',
    trait: '시작 시 ½ 확률로 진보/보수 확정. 청년·신도시',
  },
  {
    id: 'green',
    name: '녹색시대당',
    short: '녹색',
    block: 'balanced',
    axis: { economy: -1, society: 0, environment: 2, security: -1 },
    support: 8,
    funds: 150,
    corruption: 12,
    organization: 38,
    color: '#10B981',
    trait: '환경·탈성장·지방분권. 제주·강원·세종',
  },
  {
    id: 'indep',
    name: '무소속',
    short: '무소속',
    block: 'independent',
    axis: { economy: 0, society: 0, environment: 0, security: 0 },
    support: 16,
    funds: 60,
    corruption: 0,
    organization: 20,
    color: '#6B7280',
    trait: '조직력 -30%, 부패 0, 현직 프리미엄 +10%',
  },
];

/** 직접 창당 시 추가되는 가상 정당 id */
export const CUSTOM_PARTY_ID = 'custom';

export const PARTY_COLOR: Record<string, string> = {
  minsa: '#2563EB',
  yusu: '#DC2626',
  youth: '#06B6D4',
  green: '#10B981',
  indep: '#6B7280',
  custom: '#8B5CF6',
};

export const PARTY_NAME: Record<string, string> = {
  minsa: '민사당',
  yusu: '유수당',
  youth: '청년당',
  green: '녹색시대당',
  indep: '무소속',
  custom: '창당',
};

// 기획서 5.5.3 네임드 이념 12종
export const NAMED_IDEOLOGIES: NamedIdeology[] = [
  {
    id: 'socdem',
    name: '사회민주주의',
    block: 'progressive',
    axis: { economy: -1, society: -1, environment: 1, security: 0 },
    effect: '복지 카드 비용 -20%, 노동자 지지 +5',
  },
  {
    id: 'demsoc',
    name: '민주사회주의',
    block: 'progressive',
    axis: { economy: -2, society: -2, environment: 1, security: -1 },
    effect: '재분배 카드 무료(월 1), 자영업 지지 -3',
  },
  {
    id: 'liberal',
    name: '자유주의',
    block: 'progressive',
    axis: { economy: 1, society: -1, environment: 0, security: 0 },
    effect: '감세·규제완화 카드 비용 -15%, 청년 +2',
  },
  {
    id: 'conservative',
    name: '보수주의',
    block: 'conservative',
    axis: { economy: 1, society: 2, environment: -1, security: 1 },
    effect: '치안·전통 카드 정치자본 +1, 고령 +3',
  },
  {
    id: 'neolib',
    name: '신자유주의',
    block: 'conservative',
    axis: { economy: 2, society: 1, environment: -1, security: 1 },
    effect: '세입 +8%, 복지 카드 비용 +25%',
  },
  {
    id: 'christdem',
    name: '기독교민주주의',
    block: 'conservative',
    axis: { economy: 0, society: 1, environment: 1, security: 1 },
    effect: '가족·복지 균형, 중장년 +2',
  },
  {
    id: 'ecology',
    name: '생태주의',
    block: 'balanced',
    axis: { economy: -1, society: 0, environment: 2, security: -1 },
    effect: '환경 카드 무료(월 1), 산업단지 건설비 +20%',
  },
  {
    id: 'regional',
    name: '지역주의',
    block: 'balanced',
    axis: { economy: 0, society: 1, environment: 0, security: 0 },
    effect: '출신 권역 지지 +15%p, 타 권역 -3%p',
  },
  {
    id: 'youthpop',
    name: '청년포퓰리즘',
    block: 'progressive',
    axis: { economy: -1, society: -1, environment: 0, security: 0 },
    effect: '청년 지지 +8, 재정 건전성 -10%',
  },
  {
    id: 'techno',
    name: '기술관료주의',
    block: 'balanced',
    axis: { economy: 1, society: 0, environment: 1, security: 0 },
    effect: '인프라 건설비 -12%, 정치자본 -1/월',
  },
  {
    id: 'natcon',
    name: '국민보수주의',
    block: 'conservative',
    axis: { economy: 1, society: 2, environment: -1, security: 2 },
    effect: '안보 이벤트 대응 +20%, 관광 -5%',
  },
  {
    id: 'coop',
    name: '협동조합주의',
    block: 'balanced',
    axis: { economy: -1, society: 0, environment: 1, security: 0 },
    effect: '농림어업 +6, 중소기업 +4',
  },
];

/** 창당 지지기반별 트레이드오프 (5.5.2) */
export function customPartyProfile(base: number) {
  if (base <= 3) return { funds: 40, awareness: 15, corruption: 0, note: '조직력 부족: 유세 효과 -30%' };
  if (base <= 6) return { funds: 60, awareness: 25, corruption: 0, note: '균형형 창당' };
  if (base <= 8) return { funds: 90, awareness: 35, corruption: 5, note: '"기성 정치" 이미지: 반부패 지지 -10%' };
  return { funds: 130, awareness: 45, corruption: 10, note: '국고보조금 수령 요건 즉시 충족' };
}

/** 여당 선택에 따른 세계 초기값 (2.4) */
export function rulingEffect(rulingPartyId: string) {
  const progressiveRuling = rulingPartyId === 'minsa';
  return {
    progressiveRuling,
    supportShift: progressiveRuling ? { minsa: 4, yusu: -4 } : { minsa: -4, yusu: 4 },
    corruption: progressiveRuling ? { minsa: 32, yusu: 26 } : { minsa: 26, yusu: 32 },
    note: progressiveRuling
      ? '복지 지향: 복지 카드 비용 -15%, 규제 카드 +15%'
      : '성장 지향: 산업 카드 비용 -15%, 환경 카드 +15%',
  };
}
