import type { CitizenEventDef } from '../sim/types';

// 기획서 14. 시민·돌발 이벤트 24종
export const CITIZEN_EVENTS: CitizenEventDef[] = [
  {
    id: 'C01', name: '쓰레기 소각장 갈등', condition: { popMin: 50, envMax: 60 }, weight: 1.0,
    choices: [
      { label: '강행', desc: '환경 +4, 지지 -1.5 (시위 20%)', effect: { env: 4, approval: -1.5 } },
      { label: '주민협의', desc: '재정 -15억, 지지 +0.8, 환경 +1', effect: { cash: -15, approval: 0.8, env: 1 } },
    ],
  },
  {
    id: 'C02', name: '대규모 시위', condition: { chaosMin: 45 }, weight: 1.5,
    choices: [
      { label: '대화', desc: '혼란 -6, 지지 +0.5', effect: { chaos: -6, approval: 0.5 } },
      { label: '강경 진압', desc: '혼란 -10, 지지 -2.5, 민주성 -5', effect: { chaos: -10, approval: -2.5 } },
    ],
  },
  {
    id: 'C03', name: '노조 파업', condition: { always: true }, weight: 0.8,
    choices: [
      { label: '요구 수용', desc: '재정 -20억/월, 노동자 +3.0', effect: { cash: -20, approval: 0.8, happiness: 1 } },
      { label: '대체인력', desc: '생산 -30%(30일), 노동자 -4.0', effect: { economy: -2, approval: -1.5 } },
    ],
  },
  {
    id: 'C04', name: '대형 산불', condition: { tags: ['산악'] }, weight: 1.2,
    choices: [
      { label: '총력 진화', desc: '재정 -30억, 지지 +1.2', effect: { cash: -30, approval: 1.2, env: -1 } },
      { label: '자연 소화', desc: '환경 -8, 지지 -2.0', effect: { env: -8, approval: -2.0 } },
    ],
  },
  {
    id: 'C05', name: '집중호우·홍수', condition: { always: true }, weight: 1.0,
    choices: [
      { label: '배수 정비', desc: '재정 -40억, 재난대응 +3', effect: { cash: -40, safety: 1, approval: 0.6 } },
      { label: '임시 복구', desc: '피해 2배, 지지 -2.5', effect: { cash: -20, approval: -2.5, chaos: 2 } },
    ],
  },
  {
    id: 'C06', name: '폭설 마비', condition: { tags: ['산악', '수도권'] }, weight: 0.9,
    choices: [
      { label: '제설 총동원', desc: '재정 -20억, 지지 +0.8', effect: { cash: -20, approval: 0.8 } },
      { label: '최소 제설', desc: '혼란 +5, 지지 -1.2', effect: { chaos: 5, approval: -1.2 } },
    ],
  },
  {
    id: 'C07', name: '태풍 직접 타격', condition: { tags: ['항만', '도서', '남해안'] }, weight: 1.1,
    choices: [
      { label: '사전 대피', desc: '피해 -50%, 재정 -25억', effect: { cash: -25, approval: 0.5 } },
      { label: '사후 대응', desc: '피해 100%, 지지 -3.0', effect: { cash: -40, approval: -3.0, chaos: 3 } },
    ],
  },
  {
    id: 'C08', name: '지진', condition: { tags: ['내륙', '남해안'] }, weight: 0.4,
    choices: [
      { label: '내진 보강', desc: '재정 -50억, 재난대응 +5', effect: { cash: -50, safety: 2, approval: 0.8 } },
      { label: '복구만', desc: '지지 -2.0', effect: { cash: -25, approval: -2.0 } },
    ],
  },
  {
    id: 'C09', name: '건물 붕괴·화재', condition: { always: true }, weight: 0.5,
    choices: [
      { label: '원인 조사', desc: '부패 -2, 지지 +0.5', effect: { approval: 0.5 } },
      { label: '신속 수습', desc: '지지 -1.0, 특검 위험', effect: { approval: -1.0, chaos: 2 } },
    ],
  },
  {
    id: 'C10', name: '미세먼지 비상', condition: { envMax: 60 }, weight: 1.0,
    choices: [
      { label: '공장 감축', desc: '산업 -15%, 환경 +3, 지지 +1.0', effect: { env: 3, economy: -1, approval: 1.0 } },
      { label: '계속 가동', desc: '환경 -4, 지지 -1.8', effect: { env: -4, approval: -1.8 } },
    ],
  },
  {
    id: 'C11', name: '전력 블랙아웃', condition: { always: true }, weight: 0.7,
    choices: [
      { label: '긴급 구매', desc: '재정 -35억', effect: { cash: -35, approval: 0.2 } },
      { label: '순환 단전', desc: '혼란 +8, 지지 -2.2', effect: { chaos: 8, approval: -2.2 } },
    ],
  },
  {
    id: 'C12', name: '급수 중단', condition: { always: true }, weight: 0.6,
    choices: [
      { label: '긴급 복구', desc: '재정 -25억', effect: { cash: -25, approval: 0.3 } },
      { label: '급수차', desc: '혼란 +5, 지지 -1.5', effect: { chaos: 5, approval: -1.5 } },
    ],
  },
  {
    id: 'C13', name: '학교 급식 파동', condition: { always: true }, weight: 0.6,
    choices: [
      { label: '전면 교체', desc: '재정 -10억, 지지 +0.5', effect: { cash: -10, approval: 0.5 } },
      { label: '부분 조치', desc: '학부모 -2.0', effect: { approval: -1.2 } },
    ],
  },
  {
    id: 'C14', name: '청년 실업 시위', condition: { always: true }, weight: 0.9,
    choices: [
      { label: '청년 일자리', desc: '재정 -30억, 청년 +3.0', effect: { cash: -30, approval: 1.2, happiness: 2 } },
      { label: '방관', desc: '혼란 +6, 청년 -4.0', effect: { chaos: 6, approval: -2.0 } },
    ],
  },
  {
    id: 'C15', name: '전세 사기 사건', condition: { always: true }, weight: 0.7,
    choices: [
      { label: '피해 지원', desc: '재정 -40억, 지지 +1.5', effect: { cash: -40, approval: 1.5 } },
      { label: '법적 대응만', desc: '지지 -2.0', effect: { approval: -2.0 } },
    ],
  },
  {
    id: 'C16', name: '혐오·갈등 시위', condition: { chaosMin: 55 }, weight: 0.8,
    choices: [
      { label: '대화 중재', desc: '혼란 -4', effect: { chaos: -4 } },
      { label: '공권력', desc: '혼란 -6, 지지 -1.5', effect: { chaos: -6, approval: -1.5 } },
    ],
  },
  {
    id: 'C17', name: '문화재 훼손', condition: { tags: ['문화유산', '관광'] }, weight: 0.5,
    choices: [
      { label: '복원', desc: '재정 -25억, 관광 +2', effect: { cash: -25, tourism: 2, approval: 0.5 } },
      { label: '방치', desc: '관광 -4, 지지 -1.8', effect: { tourism: -4, approval: -1.8 } },
    ],
  },
  {
    id: 'C18', name: '유명인 스캔들 연루', condition: { always: true }, weight: 0.6,
    choices: [
      { label: '선긋기', desc: '지지 -0.3', effect: { approval: -0.3 } },
      { label: '옹호', desc: '50% 지지 +1.0 / 50% -2.0', effect: { approval: 0.4 } },
    ],
  },
  {
    id: 'C19', name: '언론 폭로', condition: { corruptionMin: 50 }, weight: 1.0,
    choices: [
      { label: '해명', desc: '지지 -0.8', effect: { approval: -0.8 } },
      { label: '침묵', desc: '지지 -1.5, 부패 +2', effect: { approval: -1.5 } },
    ],
  },
  {
    id: 'C20', name: '감염병 집단 발생', condition: { always: true }, weight: 0.6,
    choices: [
      { label: '방역', desc: '재정 -30억, 의료 +2', effect: { cash: -30, medical: 2, approval: 0.5 } },
      { label: '자율', desc: '확산, 행복 -4', effect: { happiness: -4, approval: -1.5 } },
    ],
  },
  {
    id: 'C21', name: '교통 대란', condition: { chaosMin: 40 }, weight: 0.7,
    choices: [
      { label: '긴급 공사', desc: '재정 -30억, 혼잡 -5', effect: { cash: -30, chaos: -5 } },
      { label: '우회 안내', desc: '지지 -1.0', effect: { approval: -1.0 } },
    ],
  },
  {
    id: 'C22', name: '재개발 갈등', condition: { popMin: 100 }, weight: 0.6,
    choices: [
      { label: '주민 투표', desc: '지지 +0.5 (30% 무산)', effect: { approval: 0.5 } },
      { label: '강행', desc: '지지 -1.5, 소송 25%', effect: { approval: -1.5, chaos: 1 } },
    ],
  },
  {
    id: 'C23', name: '독도 영유권 도발', condition: { tags: ['안보'] }, weight: 3.0,
    choices: [
      { label: '강력 대응', desc: '전국 지지 +1.5, 국제 긴장 +5', effect: { approval: 1.5, tourism: 1 } },
      { label: '외교 채널', desc: '지지 +0.5, 긴장 +1', effect: { approval: 0.5 } },
    ],
  },
  {
    id: 'C24', name: '제2공항 갈등', condition: { tags: ['도서'] }, weight: 1.5,
    choices: [
      { label: '추진', desc: '관광 +6, 환경 -5, 지지 -2.0', effect: { tourism: 6, env: -5, approval: -2.0 } },
      { label: '백지화', desc: '환경 +4, 관광 -2, 지지 +1.0', effect: { env: 4, tourism: -2, approval: 1.0 } },
    ],
  },
  // ── v1.2 한반도 접경·안보 이벤트 ───────────────────────────
  {
    id: 'C25', name: '접경지역 군사훈련 소음 갈등', condition: { tags: ['접경'] }, weight: 1.2,
    choices: [
      { label: '방음·이주 지원', desc: '재정 -25억, 지지 +1.0, 행복 +1', effect: { cash: -25, approval: 1.0, happiness: 1 } },
      { label: '훈련 우선', desc: '지지 -1.8, 치안 +2', effect: { approval: -1.8, safety: 2 } },
    ],
  },
  {
    id: 'C26', name: '오물풍선 · GPS 교란', condition: { tags: ['접경', '수도권', '서해안'] }, weight: 1.3,
    choices: [
      { label: '긴급 대응', desc: '재정 -15억, 혼란 -3, 지지 +0.6', effect: { cash: -15, chaos: -3, approval: 0.6 } },
      { label: '무시', desc: '혼란 +5, 지지 -1.5', effect: { chaos: 5, approval: -1.5 } },
    ],
  },
  {
    id: 'C27', name: '탈북민 정착 지원 요청', condition: { tags: ['접경', '수도권'] }, weight: 0.8,
    choices: [
      { label: '정착 지원 확대', desc: '재정 -20억, 지지 +0.8, 행복 +1', effect: { cash: -20, approval: 0.8, happiness: 1 } },
      { label: '최소 지원', desc: '지지 -1.0, 혼란 +2', effect: { approval: -1.0, chaos: 2 } },
    ],
  },
  {
    id: 'C28', name: '북한 어선 표류 · 구조', condition: { tags: ['서해안', '도서'] }, weight: 0.7,
    choices: [
      { label: '인도적 구조', desc: '재정 -10억, 지지 +1.2', effect: { cash: -10, approval: 1.2 } },
      { label: '원칙대로 송환', desc: '지지 -0.6, 혼란 +1', effect: { approval: -0.6, chaos: 1 } },
    ],
  },
];

export const CITIZEN_EVENT_BY_ID: Record<string, CitizenEventDef> = Object.fromEntries(
  CITIZEN_EVENTS.map((e) => [e.id, e]),
);
