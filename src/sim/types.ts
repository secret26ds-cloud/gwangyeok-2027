// ─────────────────────────────────────────────────────────────
// 광역정치 2027 — 공용 타입 정의
// 기획서(korea-city-politics-sim-design.md)의 엔티티를 1:1로 옮긴 것.
// ─────────────────────────────────────────────────────────────

export type InfraKey =
  | 'road'
  | 'rail'
  | 'port'
  | 'air'
  | 'power'
  | 'water'
  | 'telecom'
  | 'medical'
  | 'edu';

export type Speed = 0 | 0.5 | 1 | 2 | 4;

export type DifficultyId = 'easy' | 'normal' | 'hard' | 'hardcore';

export type IdeologyBlock = 'progressive' | 'conservative' | 'balanced' | 'independent';

/** 이념 4축 (-2 ~ +2) */
export interface IdeologyAxis {
  economy: number;
  society: number;
  environment: number;
  security: number;
}

export type BuildingCategory = 'industry' | 'housing' | 'transport' | 'security' | 'welfare' | 'tourism' | 'energy';

/** 건물 효과는 "초기값 대비 변화량"으로만 누적된다. */
export interface EffectBlock {
  economy?: number;
  jobs?: number;
  env?: number;
  safety?: number;
  tourism?: number;
  culture?: number;
  welfare?: number;
  happiness?: number;
  chaos?: number;
  medical?: number;
  edu?: number;
  housing?: number;
  humanCapital?: number;
  power?: number;
  logistics?: number;
  disaster?: number;
  corruptionPerYear?: number;
  politicalCapital?: number;
  approval?: number;
  infra?: Partial<Record<InfraKey, number>>;
  /** 예산 변화(억) */
  cash?: number;
  /** 관광 수입(억/월, 100 기준) — 건물 전용 */
  tourismIncome?: number;
  /** 공기업 수입(억/월) — 건물 전용 */
  utility?: number;
}

export type Requirement = Partial<Record<InfraKey, number>> & {
  tourism?: number;
  env?: number;
  culture?: number;
};

export interface BuildingDef {
  id: string;
  name: string;
  category: BuildingCategory;
  cost: number;
  upkeep: number;
  days: number;
  slots: number;
  req?: Requirement;
  reqHumanCapital?: number;
  effect: EffectBlock;
  /** 공기업 수입(억/월) */
  utility?: number;
  /** 관광 수입(억/월, 관광수요 100 기준) */
  tourismIncome?: number;
  desc: string;
}

export interface RegionDef {
  id: string;
  name: string;
  short: string;
  catchphrase: string;
  tags: string[];
  unitCost: number;
  pop: number;
  popTrend: number;
  housing: number;
  infra: Record<InfraKey, number>;
  index: {
    economy: number;
    safety: number;
    env: number;
    tourism: number;
    chaos: number;
    happiness: number;
  };
  cash: number;
  income: number;
  subsidy: number;
  /** 기본 건물이 점유한 슬롯 외에 남는 여유 슬롯 수 */
  freeSlots: number;
  baseBuildings: string[];
  support: Record<string, number>;
  bonus: { label: string; value: string }[];
  strengths: string[];
  weaknesses: string[];
  hint: string;
  tier: 1 | 2 | 3;
  corruptionBase?: number;
}

export interface PartyDef {
  id: string;
  name: string;
  short: string;
  block: IdeologyBlock;
  axis: IdeologyAxis;
  support: number;
  funds: number;
  corruption: number;
  organization: number;
  color: string;
  trait: string;
}

export interface NamedIdeology {
  id: string;
  name: string;
  block: 'progressive' | 'conservative' | 'balanced';
  axis: IdeologyAxis;
  effect: string;
}

export type WorldEventTone = 'boom' | 'crisis' | 'neutral';

export interface WorldEventDef {
  id: string;
  name: string;
  days: number;
  annualChance: number;
  tone: WorldEventTone;
  indexDelta: Partial<Record<WorldIndexKey, number>>;
  benefitTags: Record<string, number>;
  harmTags: Record<string, number>;
  hint: string;
  /** 권역 경제지수 총 변화량 (태그 배율 적용 전) */
  regionEconomy?: number;
  /** 권역 관광지수 총 변화량 */
  regionTourism?: number;
}

export type WorldIndexKey =
  | 'economy'
  | 'fx'
  | 'oil'
  | 'rate'
  | 'tariff'
  | 'shipping'
  | 'tourist'
  | 'geopolitics';

export type WorldIndices = Record<WorldIndexKey, number>;

export type PolicyCategory =
  | 'tax'
  | 'welfare'
  | 'industry'
  | 'regulation'
  | 'transport'
  | 'politics'
  | 'president';

export interface PolicyDef {
  id: string;
  name: string;
  category: PolicyCategory;
  pc: number;
  cost?: number;
  monthlyCost?: number;
  /** 즉시 현금 변화(억) */
  cash?: number;
  cooldown: number;
  /** 즉시 1회 효과 */
  instant?: EffectBlock;
  /** 지속 효과 (월 누적) */
  perMonth?: EffectBlock;
  days?: number;
  approval?: number;
  corruption?: number;
  side: string;
  desc: string;
  presidentialOnly?: boolean;
  /** 대통령 행보 시 각 당 부패도 변화 [집권당, 야당] */
  presidentCorruption?: [number, number];
  chaos?: number;
  national?: boolean;
}

export interface CompanyDef {
  id: string;
  name: string;
  req: Partial<Record<InfraKey, number>>;
  reqHumanCapital?: number;
  reqTags?: string[];
  investment: number;
  slots: number;
  jobs: number;
  tax: number;
  exit: string;
  tags: string[];
}

export interface CitizenEventDef {
  id: string;
  name: string;
  condition: { popMin?: number; chaosMin?: number; envMax?: number; corruptionMin?: number; tags?: string[]; always?: boolean };
  choices: { label: string; desc: string; effect: EffectBlock & { cash?: number } }[];
  regionTag?: string;
  weight: number;
}

// ── 런타임 상태 ────────────────────────────────────────────

export interface BuildingInstance {
  uid: string;
  defId: string;
  level: number;
  builtDay: number;
  condition: number;
}

export interface Construction {
  uid: string;
  defId: string;
  kind: 'build' | 'upgrade';
  targetLevel: number;
  daysLeft: number;
  totalDays: number;
  paid: number;
  /** 업그레이드 대상 건물의 uid (kind === 'upgrade' 일 때만) */
  targetUid?: string;
}

/** 손패 슬롯 수 — 슬롯 위치가 고정되어 카드가 섞이지 않는다 */
export const HAND_SIZE = 5;

export interface Modifier {
  id: string;
  label: string;
  daysLeft: number;
  effect: EffectBlock;
  source: string;
  monthlyCost?: number;
}

export interface CompanyProject {
  uid: string;
  companyId: string;
  stage: 'negotiating' | 'building' | 'operating';
  daysLeft: number;
  tax: number;
  jobs: number;
  monthsViolating: number;
}

export interface RegionState {
  id: string;
  defId: string;
  isPlayer: boolean;
  pop: number;
  popHistory: number[];
  housing: number;
  base: {
    economy: number;
    safety: number;
    env: number;
    tourism: number;
    chaos: number;
    happiness: number;
    humanCapital: number;
    culture: number;
    infra: number;
  };
  baseEffect: EffectBlock;
  infra: Record<InfraKey, number>;
  economy: number;
  safety: number;
  env: number;
  tourism: number;
  chaos: number;
  happiness: number;
  culture: number;
  welfare: number;
  humanCapital: number;
  cash: number;
  debt: number;
  credit: string;
  monthlyIncome: number;
  monthlyCost: number;
  netHistory: number[];
  incomeParts: { tax: number; subsidy: number; tourism: number; utility: number; trade: number };
  costParts: { upkeep: number; staff: number; interest: number; policy: number; admin: number };
  slotsTotal: number;
  buildings: BuildingInstance[];
  constructions: Construction[];
  support: Record<string, number>;
  mayor: { partyId: string; name: string; approval: number; termStart: number; termEnd: number };
  modifiers: Modifier[];
  companies: CompanyProject[];
  unemployment: number;
  prices: number;
  corruption: number;
  /** AI가 마지막으로 판단한 우선순위(디버그/표시용) */
  aiFocus: string;
}

export interface PartyState {
  id: string;
  name: string;
  short: string;
  block: IdeologyBlock;
  axis: IdeologyAxis;
  color: string;
  support: number;
  corruption: number;
  funds: number;
  organization: number;
  factionSupport: number;
  isRuling: boolean;
  isPlayer: boolean;
  seats: number;
}

export type NewsTone = 'normal' | 'social' | 'politics' | 'world' | 'company' | 'disaster' | 'good' | 'bad';

export interface NewsItem {
  id: string;
  day: number;
  date: string;
  tone: NewsTone;
  text: string;
}

export interface ActiveWorldEvent {
  id: string;
  startDay: number;
  endDay: number;
  applied: boolean;
}

export type PendingKind = 'citizen' | 'company' | 'scandal' | 'world' | 'election' | 'info' | 'impeach';

export interface PendingEvent {
  uid: string;
  kind: PendingKind;
  defId: string;
  title: string;
  body: string;
  choices: { label: string; desc: string }[];
  createdDay: number;
  regionId?: string;
  meta?: Record<string, number | string>;
  pauseGame: boolean;
}

export type ElectionKind = 'local' | 'presidential';

export interface Candidate {
  id: string;
  name: string;
  partyId: string;
  isPlayer: boolean;
  awareness: number;
  drive: number;
  integrity: number;
  localBase: number;
  voteShare: number;
  raw: number;
}

export interface ElectionState {
  kind: ElectionKind;
  dateDay: number;
  regionId?: string;
  phase: 'upcoming' | 'campaign' | 'primary' | 'counting' | 'done';
  candidates: Candidate[];
  playerRunning: boolean;
  campaignFunds: number;
  actionsUsed: Record<string, number>;
  campaignBonus: Record<string, number>;
  result?: ElectionResult;
}

export interface ElectionResult {
  kind: ElectionKind;
  dateDay: number;
  regionId?: string;
  winnerPartyId: string;
  winnerName: string;
  playerWon: boolean;
  fraudulent: boolean;
  turnout: number;
  rows: { name: string; partyId: string; share: number }[];
  note: string;
}

export interface MonthlyReport {
  day: number;
  label: string;
  income: number;
  cost: number;
  net: number;
  cash: number;
  pop: number;
  approval: number;
  economy: number;
  chaos: number;
  corruption: number;
}

export interface PlayerState {
  name: string;
  age: number;
  gender: 'male' | 'female' | 'none';
  background: 'bureaucrat' | 'business' | 'activist';
  partyId: string;
  regionId: string;
  awareness: number;
  approval: number;
  integrity: number;
  drive: number;
  localBase: number;
  politicalCapital: number;
  isIncumbent: boolean;
  isPresident: boolean;
  trust: number;
  performanceScore: number;
  termStartDay: number;
  fraudWins: number;
  scandals: number;
  presidentialTerms: number;
  legacyNews: string[];
}

export interface ScheduledElection {
  kind: ElectionKind;
  dateDay: number;
  regionId?: string;
}

export interface CrisisState {
  /** 위기(부채·부패·도시 파탄)가 이어진 개월 수 */
  months: number;
  /** 마지막 위기 등급 (0=정상, 1=주의, 2=위기, 3=파탄) */
  severity: number;
  /** 마지막 탄핵/불신임 시도일 */
  lastAttemptDay: number;
  /** 탄핵 소추 횟수 */
  attempts: number;
  /** 불신임 투표에서 살아난 횟수 */
  survived: number;
  /** 파면(야인 복귀) 횟수 */
  removed: number;
}

export interface GameState {
  version: number;
  seed: number;
  label: string;
  difficulty: DifficultyId;
  absoluteDay: number;
  date: { year: number; month: number; day: number };
  speed: Speed;
  paused: boolean;
  player: PlayerState;
  parties: PartyState[];
  regions: RegionState[];
  world: { indices: WorldIndices; active: ActiveWorldEvent[] };
  news: NewsItem[];
  pending: PendingEvent[];
  /** 고정 5슬롯 손패 (빈 슬롯은 null) */
  hand: (string | null)[];
  /** 슬롯별 카드가 들어온 날 (가장 오래된 카드부터 교체) */
  handAges: number[];
  deck: string[];
  policyCooldowns: Record<string, number>;
  elections: ScheduledElection[];
  currentElection?: ElectionState;
  electionHistory: ElectionResult[];
  monthly: MonthlyReport[];
  achievements: string[];
  ended: boolean;
  endingId?: string;
  stats: {
    buildingsBuilt: number;
    companiesAttracted: number;
    scandals: number;
    monthsDeficit: number;
    fraudTriggered: number;
  };
  /** v1.2 — 재정·부패·도시 파탄 위기 및 탄핵/불신임 기록 */
  crisis: CrisisState;
  autoPauseRules: Record<string, boolean>;
  createdAt: number;
}

export interface StartOptions {
  seed: number;
  difficulty: DifficultyId;
  regionId: string;
  partyId: string;
  rulingPartyId: string;
  characterName: string;
  age: number;
  gender: 'male' | 'female' | 'none';
  background: 'bureaucrat' | 'business' | 'activist';
  customParty?: {
    name: string;
    block: 'progressive' | 'conservative';
    ideologyId: string;
    baseSupport: number;
  };
}
