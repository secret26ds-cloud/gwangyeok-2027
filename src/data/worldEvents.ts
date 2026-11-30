import type { WorldEventDef } from '../sim/types';

// 기획서 10.2 국제정세 이벤트 16종
export const WORLD_EVENTS: WorldEventDef[] = [
  {
    id: 'I01', name: '글로벌 반도체 호황', days: 180, annualChance: 0.12, tone: 'boom',
    indexDelta: { economy: 12, tariff: -5 },
    benefitTags: { 제조: 1.5, 수도권: 1.2 }, harmTags: {}, regionEconomy: 6,
    hint: '제조 권역 최대 수혜. 첨단산업단지·반도체 팹이 빛을 본다.',
  },
  {
    id: 'I02', name: '글로벌 반도체 불황', days: 240, annualChance: 0.12, tone: 'crisis',
    indexDelta: { economy: -14 },
    benefitTags: {}, harmTags: { 제조: 1.45, 수도권: 1.15 }, regionEconomy: -6,
    hint: '제조 권역 직격. 스타트업·복지 카드로 충격을 나눠라.',
  },
  {
    id: 'I03', name: '원화 약세·환율 급등', days: 120, annualChance: 0.14, tone: 'neutral',
    indexDelta: { fx: 25, oil: 8 },
    benefitTags: { 항만: 1.4, 제조: 1.25, 관광: 1.2 }, harmTags: { 내륙: 0.8, 도서: 0.85 }, regionEconomy: 4,
    hint: '수출·항만은 웃고, 수입 의존 내륙은 운다.',
  },
  {
    id: 'I04', name: '환율 안정·강세', days: 180, annualChance: 0.14, tone: 'neutral',
    indexDelta: { fx: -15 },
    benefitTags: { 내륙: 1.0, 도서: 1.0 }, harmTags: { 제조: 0.85, 관광: 0.8 }, regionEconomy: 3,
    hint: '내수·수입 물가 안정. 수출 지역은 숨이 막힌다.',
  },
  {
    id: 'I05', name: '국제 유가 쇼크', days: 90, annualChance: 0.1, tone: 'crisis',
    indexDelta: { oil: 45 },
    benefitTags: { 산악: 0.8 }, harmTags: { 제조: 1.3, 항만: 1.25, 도서: 1.35 }, regionEconomy: -6,
    hint: '물가가 뛴다. 대중교통·에너지 방어 카드가 해법.',
  },
  {
    id: 'I06', name: '원자재 쇼크(철강·비철)', days: 120, annualChance: 0.09, tone: 'crisis',
    indexDelta: { economy: -8, oil: 15 },
    benefitTags: {}, harmTags: { 철강: 1.4, 조선: 1.25, 내륙: 1.1 }, regionEconomy: -5,
    hint: '철강·조선 벨트 직격. 개발 규제 완화로 공기를 줄여라.',
  },
  {
    id: 'I07', name: '해운 물류 대란', days: 150, annualChance: 0.1, tone: 'crisis',
    indexDelta: { shipping: 80, economy: -6 },
    benefitTags: { 항만: 1.45 }, harmTags: { 내륙: 1.1, 도서: 1.2 }, regionEconomy: 4,
    hint: '항만 보유 권역은 운임 수입 폭증, 내륙은 물류비 폭탄.',
  },
  {
    id: 'I08', name: '글로벌 관광 붐', days: 200, annualChance: 0.13, tone: 'boom',
    indexDelta: { tourist: 40 },
    benefitTags: { 관광: 1.45, 도서: 1.5, 수도권: 1.15 }, harmTags: { 제조: 0.9 }, regionEconomy: 3, regionTourism: 12,
    hint: '관광 권역의 황금기. 호텔·리조트가 현금을 만든다.',
  },
  {
    id: 'I09', name: '통상 관세 압박', days: 240, annualChance: 0.11, tone: 'crisis',
    indexDelta: { tariff: 35, economy: -10 },
    benefitTags: { 내륙: 1.1 }, harmTags: { 제조: 1.35, 항만: 1.2 }, regionEconomy: -5,
    hint: '수출 타격. 통상 협상(대통령)으로 피해를 줄일 수 있다.',
  },
  {
    id: 'I10', name: '지정학 리스크·안보 긴장', days: 120, annualChance: 0.08, tone: 'crisis',
    indexDelta: { geopolitics: 35, tourist: -20, rate: 1 },
    benefitTags: { 방산: 1.4, 접경: 1.1 }, harmTags: { 관광: 1.3, 도서: 1.25 }, regionEconomy: -3, regionTourism: -8,
    hint: '방산 특수, 관광 붕괴. 대통령 외교 순방이 변수.',
  },
  {
    id: 'I11', name: '글로벌 금리 인상', days: 180, annualChance: 0.12, tone: 'crisis',
    indexDelta: { rate: 2.5 },
    benefitTags: {}, harmTags: { '*': 1.0 }, regionEconomy: -4,
    hint: '부채 이자가 뛴다. 지방채 자제·현금 확보가 답.',
  },
  {
    id: 'I12', name: '금리 인하·유동성 확대', days: 180, annualChance: 0.12, tone: 'boom',
    indexDelta: { rate: -2.0, economy: 8 },
    benefitTags: { '*': 1.0 }, harmTags: {}, regionEconomy: 4,
    hint: '건설과 투자가 살아난다. 지금 짓는 사람이 이긴다.',
  },
  {
    id: 'I13', name: '신종 감염병 확산', days: 300, annualChance: 0.04, tone: 'crisis',
    indexDelta: { economy: -18, tourist: -50 },
    benefitTags: { 바이오: 1.3 }, harmTags: { 관광: 1.5, 서해안: 1.0 }, regionEconomy: -7, regionTourism: -20,
    hint: '관광·서비스 붕괴. 의료 투자가 빛을 본다.',
  },
  {
    id: 'I14', name: '기후 이상(폭염·한파)', days: 75, annualChance: 0.15, tone: 'crisis',
    indexDelta: { oil: 12, economy: -4 },
    benefitTags: { 산악: 0.9 }, harmTags: { 농업: 1.35, 산악: 1.2, 도서: 1.2 }, regionEconomy: -3,
    hint: '농업·도서 피해. 재난대응센터가 피해를 줄인다.',
  },
  {
    id: 'I15', name: 'AI 투자 붐', days: 300, annualChance: 0.08, tone: 'boom',
    indexDelta: { economy: 15, rate: 0.5 },
    benefitTags: { 수도권: 1.25, 내륙: 1.0 }, harmTags: {}, regionEconomy: 5,
    hint: '데이터센터·R&D가 폭발한다. 전력이 부족하면 역효과.',
  },
  {
    id: 'I16', name: '탄소국경세 도입', days: 360, annualChance: 0.05, tone: 'crisis',
    indexDelta: { tariff: 20, economy: -5 },
    benefitTags: { 산악: 1.15 }, harmTags: { 석유화학: 1.3, 철강: 1.25 }, regionEconomy: -3,
    hint: '탄소세 시대. 환경 70 이상 권역은 오히려 기회.',
  },
];

export const WORLD_EVENT_BY_ID: Record<string, WorldEventDef> = Object.fromEntries(
  WORLD_EVENTS.map((e) => [e.id, e]),
);

/** 기획서 10.4 전조 뉴스 */
export const OMENS: Record<string, string> = {
  I01: '대만 TSMC 실적 예상치 30% 상회… 업계 "슈퍼사이클" 기대',
  I02: '반도체 재고 4개월치 적체… "하반기 조정 불가피"',
  I03: '미 연준 매파 발언… 원/달러 1,400원 돌파 임박',
  I04: '외환시장 안정세… 원화 강세 지속 전망',
  I05: 'OPEC+ 감산 연장… 국제 유가 배럴당 100달러 육박',
  I06: '철광석 가격 급등… 철강사 원가 압박',
  I07: '홍해 항로 차질 장기화… 컨테이너 운임 두 배',
  I08: '글로벌 여행 수요 역대 최대… 아시아 관광객 급증',
  I09: '미국, 추가 관세 검토… 수출 기업 긴장',
  I10: '한반도 주변 군사 긴장 고조… 외교 채널 가동',
  I11: '연준 추가 긴축 시사… 신흥국 자금 이탈',
  I12: '연준 금리 인하 신호… 유동성 공급 확대',
  I13: '동남아 신종 호흡기 질환 확산… 방역 당국 주시',
  I14: '기상청, 이상 기후 경보… 폭염·한파 반복',
  I15: 'AI 데이터센터 투자 러시… 전력 수요 급증',
  I16: 'EU 탄소국경세 시행 초읽기… 철강·석유화학 비상',
};
