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

  // ── v1.2 한반도 정세 10종 ──────────────────────────────────
  {
    id: 'K01', name: '남북 경협 재개 · 철도 연결', days: 300, annualChance: 0.09, tone: 'boom',
    indexDelta: { economy: 8, geopolitics: -15, tourist: 10 },
    benefitTags: { 접경: 1.5, 물류: 1.25, 내륙: 1.15, 수도권: 1.1 }, harmTags: {}, regionEconomy: 5, regionTourism: 6,
    hint: '강원 접경과 내륙 물류가 살아난다. 경의선·동해선 연결 소식에 건설이 들뜬다.',
  },
  {
    id: 'K02', name: '개성공단 재가동', days: 240, annualChance: 0.07, tone: 'boom',
    indexDelta: { economy: 5, geopolitics: -10 },
    benefitTags: { 접경: 1.4, 제조: 1.25, 항만: 1.15 }, harmTags: {}, regionEconomy: 4,
    hint: '제조·물류 권역의 임가공 물량이 늘어난다. 노동·물류 비용이 내려간다.',
  },
  {
    id: 'K03', name: '서해 NLL 군사적 긴장', days: 120, annualChance: 0.1, tone: 'crisis',
    indexDelta: { geopolitics: 30, tourist: -15 },
    benefitTags: { 방산: 1.3 }, harmTags: { 서해안: 1.4, 항만: 1.2, 관광: 1.15 }, regionEconomy: -6, regionTourism: -8,
    hint: '서해안 어업·항만이 얼어붙고 관광 예약이 취소된다. 방산주만 웃는다.',
  },
  {
    id: 'K04', name: '북한 미사일 도발', days: 90, annualChance: 0.11, tone: 'crisis',
    indexDelta: { geopolitics: 35, tourist: -20, rate: 0.5 },
    benefitTags: { 방산: 1.4 }, harmTags: { 접경: 1.5, 수도권: 1.2, 도서: 1.25, 관광: 1.2 }, regionEconomy: -5, regionTourism: -10,
    hint: '접경·수도권 긴장이 최고조. 안보 이슈가 정치 자본을 흔든다.',
  },
  {
    id: 'K05', name: 'K-방산 수출 호황', days: 300, annualChance: 0.09, tone: 'boom',
    indexDelta: { economy: 9, geopolitics: 5 },
    benefitTags: { 방산: 1.7, 기계: 1.3, 남해안: 1.2, 항만: 1.15 }, harmTags: {}, regionEconomy: 6,
    hint: '경남·울산 방산 벨트에 수주 잔고가 쌓인다. 협력업체까지 특수.',
  },
  {
    id: 'K06', name: '한미 통상 협상 타결', days: 180, annualChance: 0.08, tone: 'boom',
    indexDelta: { tariff: -15, economy: 6, fx: -5 },
    benefitTags: { 제조: 1.3, 항만: 1.2, 내륙: 1.1 }, harmTags: {}, regionEconomy: 4,
    hint: '관세 부담이 내려가 수출 권역이 숨을 튼다. 통상 협상 카드와 겹치면 효과가 크다.',
  },
  {
    id: 'K07', name: '중국 단체관광 재개', days: 240, annualChance: 0.1, tone: 'boom',
    indexDelta: { tourist: 35, economy: 3 },
    benefitTags: { 관광: 1.4, 도서: 1.35, 수도권: 1.15, 항만: 1.1 }, harmTags: {}, regionEconomy: 3, regionTourism: 12,
    hint: '면세·호텔·카지노가 다시 돌아간다. 제주·서울·부산 관광이 먼저 웃는다.',
  },
  {
    id: 'K08', name: '일본 수출규제 · 비자 갈등', days: 180, annualChance: 0.08, tone: 'crisis',
    indexDelta: { tariff: 20, economy: -7, tourist: -25 },
    benefitTags: {}, harmTags: { 전자: 1.5, 철강: 1.3, 관광: 1.3, 항만: 1.15 }, regionEconomy: -5, regionTourism: -10,
    hint: '소재·부품 공급이 막히고 일본인 관광객이 끊긴다. 전자·철강 권역 직격.',
  },
  {
    id: 'K09', name: 'DMZ 평화관광 개방', days: 200, annualChance: 0.06, tone: 'boom',
    indexDelta: { tourist: 20, geopolitics: -10 },
    benefitTags: { 접경: 1.6, 관광: 1.25, 문화유산: 1.15 }, harmTags: {}, regionEconomy: 2, regionTourism: 14,
    hint: '철원·양구·파주가 관광 전선으로 바뀐다. 접경 권역의 숙박·식음이 폭증.',
  },
  {
    id: 'K10', name: '북한 수해 · 식량 지원 요청', days: 120, annualChance: 0.06, tone: 'neutral',
    indexDelta: { geopolitics: -5, economy: 2 },
    benefitTags: { 접경: 1.25, 농업: 1.15 }, harmTags: {}, regionEconomy: 2,
    hint: '지원 물자·농기계 수요가 생긴다. 접경·농업 권역은 정치적 명분도 얻는다.',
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
  K01: '남북 실무회담 재개… 경의선·동해선 연결 사전 점검',
  K02: '개성공단 입주 기업 재입주 신청… 제조업계 기대',
  K03: '서해 NLL 인근 어선 통제 강화… 어민 긴장',
  K04: '북한, 동해상 미사일 발사… 안보 긴장 고조',
  K05: 'K-방산 대형 수주 소식… 잔고 사상 최대',
  K06: '한미 통상 실무협상 막바지… 관세 완화 기대',
  K07: '중국 단체관광 허용 검토… 여행업계 술렁',
  K08: '일본, 수출 규제 검토… 부품 공급망 비상',
  K09: 'DMZ 평화관광 시범 개방 논의… 접경 지자체 기대',
  K10: '북한 수해 복구 지원 요청… 정부 검토 착수',
};
