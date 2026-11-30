import type { DifficultyId, InfraKey } from '../sim/types';

// 모든 계수를 한 곳에 (기획서 18.3 balance.json 정신)
export const BALANCE = {
  speed: { yearDays: 360, monthDays: 30, dayPerSecond: 1 },
  pop: { magnetCoef: 0.03, clampMin: -0.5, clampMax: 1.0 },
  converge: { economy: 0.12, safety: 0.15, env: 0.12, chaos: 0.15, happiness: 0.12, tourism: 0.1 },
  finance: {
    taxPerPop: 0.42,
    /** 1인당 인건비 */
    staffPerPop: 0.315,
    /** 도시 규모의 불경제 — 인구가 많을수록 1인당 행정비가 가파르게 높아진다 */
    staffScalePop: 2900,
    /** 규모 불경제 곡선 지수 (1이면 선형, 클수록 대도시 부담이 급해진다) */
    staffScaleExp: 1.85,
    /** 건물 유지비 계수 */
    upkeepCoef: 1.25,
    /** 건물 레벨 1단계당 유지비 증가 (레벨3 = 2.9배 → 2.5배) */
    upkeepLevelStep: 0.75,
    /** 지방세 대비 행정·복지 필수 지출 비율 */
    adminRate: 0.115,
    /** 정책 카드 월 지출 계수 */
    policyCoef: 0.9,
    /** 고정 억 단위 정책비를 권역 세입 규모에 맞춰 보정하는 배율 범위 */
    policyScaleDiv: 450,
    policyScaleMin: 0.32,
    policyScaleMax: 1.0,
    /** 해마다 오르는 인건비·행정비 상승률 (v1.1.1: 3% → 2%) */
    wageGrowthPerYear: 0.02,
    /** 경제지수 세수 계수 상한 — 초과분은 35%만 반영 (장기 흑자 폭주 방지) */
    taxEconomyCap: 1.25,
    corruptionTaxMax: 0.15,
    minSubsidyPop: 5,
    minSubsidy: 15,
  },
  corruption: {
    longTermPerMonth: 0.2,
    passivePerMonth: 0.06,
    scandalBase: 0.02,
    scandalDiv: 1200,
    scandalChaosDiv: 2000,
    rigBase: [
      { min: 80, max: 84, p: 0.0003 },
      { min: 85, max: 89, p: 0.0008 },
      { min: 90, max: 94, p: 0.0025 },
      { min: 95, max: 99, p: 0.006 },
      { min: 100, max: 100, p: 0.015 },
    ],
  },
  election: {
    localDeposit: 5,
    presDeposit: 3,
    campaignMin: 200,
    campaignMax: 600,
    presAge: 40,
    localAge: 25,
  },
  ai: {
    efficiency: { easy: 0.8, normal: 1.0, hard: 1.15, hardcore: 1.3 } as Record<DifficultyId, number>,
  },
};

export const DIFFICULTY = {
  easy: {
    id: 'easy' as DifficultyId,
    name: '쉬움',
    ai: 0.8,
    cash: 1.3,
    income: 1.1,
    event: 0.8,
    fraud: 0.5,
    note: '파산 직전 30일 전으로 되돌리기 1회',
  },
  normal: {
    id: 'normal' as DifficultyId,
    name: '보통',
    ai: 1.0,
    cash: 1.0,
    income: 1.0,
    event: 1.0,
    fraud: 1.0,
    note: '기본 밸런스',
  },
  hard: {
    id: 'hard' as DifficultyId,
    name: '어려움',
    ai: 1.15,
    cash: 0.85,
    income: 0.95,
    event: 1.15,
    fraud: 1.5,
    note: 'AI가 연합 견제',
  },
  hardcore: {
    id: 'hardcore' as DifficultyId,
    name: '하드코어',
    ai: 1.3,
    cash: 0.7,
    income: 0.9,
    event: 1.3,
    fraud: 2.0,
    note: '저장 1슬롯, 자동저장 없음',
  },
};

export const INFRA_WEIGHTS: Record<InfraKey, number> = {
  road: 0.2,
  rail: 0.14,
  port: 0.1,
  air: 0.08,
  power: 0.14,
  water: 0.1,
  telecom: 0.12,
  medical: 0.06,
  edu: 0.06,
};

export const INFRA_LABEL: Record<InfraKey, string> = {
  road: '도로',
  rail: '철도',
  port: '항만',
  air: '공항',
  power: '전력',
  water: '수도',
  telecom: '통신',
  medical: '의료',
  edu: '교육',
};

export const CREDIT_TABLE = [
  { grade: 'AAA', limit: 0.5, rate: 2.2 },
  { grade: 'AA', limit: 1.0, rate: 2.6 },
  { grade: 'A', limit: 1.5, rate: 3.0 },
  { grade: 'BBB', limit: 2.5, rate: 3.6 },
  { grade: 'BB', limit: 3.5, rate: 4.4 },
  { grade: 'B', limit: 5.0, rate: 5.4 },
  { grade: 'CCC', limit: 7.0, rate: 6.8 },
  { grade: 'CC', limit: 10.0, rate: 8.5 },
  { grade: 'D', limit: Infinity, rate: 11.0 },
];
