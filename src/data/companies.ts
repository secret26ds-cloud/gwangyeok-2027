import type { CompanyDef } from '../sim/types';

// 기획서 11.2 기업 카탈로그 13종
export const COMPANY_DEFS: CompanyDef[] = [
  {
    id: 'F01', name: '글로벌 반도체 팹',
    req: { power: 5, water: 5, road: 4 }, reqHumanCapital: 120, reqTags: ['제조'],
    investment: 12000, slots: 6, jobs: 1.2, tax: 45,
    exit: '환경<40, 부패>70, 전력부족', tags: ['제조', '반도체'],
  },
  {
    id: 'F02', name: '대기업 R&D 센터',
    req: { edu: 4, telecom: 4 }, reqHumanCapital: 110,
    investment: 1800, slots: 2, jobs: 0.5, tax: 25,
    exit: '인적자본<100, 3년 연속 적자', tags: ['R&D'],
  },
  {
    id: 'F03', name: '글로벌 물류 허브',
    req: { road: 4 }, reqTags: ['항만', '관광', '제조', '수도권'],
    investment: 2400, slots: 4, jobs: 0.8, tax: 22,
    exit: '물류비 상승 6개월, 통행료 인상', tags: ['물류'],
  },
  {
    id: 'F04', name: '친환경 에너지 단지',
    req: { power: 3 }, reqTags: ['산악', '도서', '서해안'],
    investment: 3200, slots: 4, jobs: 0.4, tax: 14,
    exit: '환경<55, 원전 확대', tags: ['에너지'],
  },
  {
    id: 'F05', name: '글로벌 관광 리조트',
    req: { air: 2 }, reqTags: ['관광', '도서'],
    investment: 1500, slots: 4, jobs: 0.6, tax: 18,
    exit: '치안<45, 재난 반복, 환경<50', tags: ['관광'],
  },
  {
    id: 'F06', name: '금융 본사·핀테크',
    req: { telecom: 5 }, reqTags: ['금융중심', '수도권'],
    investment: 900, slots: 3, jobs: 0.3, tax: 30,
    exit: '부패>65, 혼란>50', tags: ['금융'],
  },
  {
    id: 'F07', name: '바이오 클러스터',
    req: { edu: 4, medical: 4 }, reqHumanCapital: 105,
    investment: 1200, slots: 3, jobs: 0.4, tax: 20,
    exit: '의료<55, 인적자본<95', tags: ['바이오'],
  },
  {
    id: 'F08', name: '하이퍼스케일 데이터센터',
    req: { power: 4, water: 4, telecom: 5 },
    investment: 2800, slots: 3, jobs: 0.2, tax: 16,
    exit: '정전 3회, 전력<60', tags: ['AI'],
  },
  {
    id: 'F09', name: '이차전지 공장',
    req: { power: 4, road: 4 }, reqTags: ['제조', '충북', '경북'],
    investment: 4500, slots: 4, jobs: 1.0, tax: 35,
    exit: '원자재 쇼크 2회, 환경<45', tags: ['제조'],
  },
  {
    id: 'F10', name: '조선·해양플랜트',
    req: { port: 5 }, reqTags: ['조선', '기계'],
    investment: 3000, slots: 4, jobs: 0.7, tax: 20,
    exit: '조선 불황 12개월', tags: ['조선'],
  },
  {
    id: 'F11', name: '방산 기업',
    req: { road: 3 }, reqTags: ['방산', '접경'],
    investment: 1600, slots: 3, jobs: 0.5, tax: 15,
    exit: '지정학리스크<20, 평화협정', tags: ['방산'],
  },
  {
    id: 'F12', name: '콘텐츠 스튜디오',
    req: { telecom: 4 }, reqTags: ['관광', '수도권', '문화유산'],
    investment: 600, slots: 2, jobs: 0.2, tax: 10,
    exit: '문화<45, 인재 유출', tags: ['콘텐츠'],
  },
  {
    id: 'F13', name: '농식품 수출 단지',
    req: { road: 3 }, reqTags: ['농업', '1차산업'],
    investment: 400, slots: 3, jobs: 0.2, tax: 8,
    exit: '관세장벽>60, 물류비 급등', tags: ['농식품'],
  },
];

export const COMPANY_BY_ID: Record<string, CompanyDef> = Object.fromEntries(
  COMPANY_DEFS.map((c) => [c.id, c]),
);

/** 유치 인센티브 (11.3) */
export const INCENTIVES = [
  { id: 'tax3', label: '세금 3년 감면', score: 4, cash: 0, corruption: 0, taxLoss: 0.15, note: '세수 -15%(3년)' },
  { id: 'tax5', label: '세금 5년 감면', score: 8, cash: 0, corruption: 3, taxLoss: 0.25, note: '세수 -25%(5년), 부패 +3' },
  { id: 'land', label: '부지 무상 제공', score: 6, cash: 0, corruption: 5, taxLoss: 0, note: '부패 +5' },
  { id: 'cash', label: '현금 보조 100억', score: 5, cash: 100, corruption: 4, taxLoss: 0, note: '부패 +4, 감사 리스크' },
  { id: 'dereg', label: '규제 특례', score: 7, cash: 0, corruption: 3, taxLoss: 0, note: '환경 -5, 주민 반발 15%' },
] as const;
