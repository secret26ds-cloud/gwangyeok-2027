import type {
  ActiveWorldEvent,
  BuildingDef,
  Construction,
  ElectionResult,
  ElectionState,
  GameState,
  NewsTone,
  PartyState,
  PendingEvent,
  PlayerState,
  RegionState,
  StartOptions,
  WorldIndices,
} from './types';
import { HAND_SIZE } from './types';
import { REGION_BY_ID, REGION_DEFS } from '../data/regions';
import { CUSTOM_PARTY_ID, PARTY_DEFS, PARTY_COLOR, customPartyProfile, rulingEffect } from '../data/parties';
import { BUILDING_BY_ID } from '../data/buildings';
import { BASIC_POLICIES, POLICY_BY_ID, POLICY_DEFS } from '../data/policies';
import { WORLD_EVENT_BY_ID, WORLD_EVENTS, OMENS } from '../data/worldEvents';
import { COMPANY_BY_ID } from '../data/companies';
import { CITIZEN_EVENTS, CITIZEN_EVENT_BY_ID } from '../data/citizenEvents';
import { BALANCE, DIFFICULTY } from '../data/balance';
import { clamp, hashSeed, Rng } from './rng';
import { absoluteFromDate, dateFromAbsolute, ELECTION_SCHEDULE, electionLabel, formatDate } from './calendar';
import {
  computeCost,
  computeIncome,
  corruptionPenalty,
  creditOf,
  effectDelta,
  updateIndices,
  updatePopulation,
  migratePopulation,
  attraction,
  housingIndex,
  humanCapital,
  infraScore,
  unitCostOf,
} from './economy';
import { aiWeekly, buildCost, canBuild, freeSlots, slotsTotalOf, slotsUsed } from './ai';
import { corruptionTier, fraudChance, scandalChance, applyPresidentCorruption } from './corruption';
import { createLocalElection, createPresidentialElection, eligibility, gradeOf, resolveElection } from './elections';

// ─────────────────────────────────────────────────────────────
// 초기화
// ─────────────────────────────────────────────────────────────

function makePartyState(def: (typeof PARTY_DEFS)[number]): PartyState {
  return {
    id: def.id,
    name: def.name,
    short: def.short,
    block: def.block,
    axis: { ...def.axis },
    color: def.color,
    support: def.support,
    corruption: def.corruption,
    funds: def.funds,
    organization: def.organization,
    factionSupport: def.id === 'indep' ? 40 : 60,
    isRuling: false,
    isPlayer: false,
    seats: Math.round(def.support * 3),
  };
}

function makeRegion(game: Partial<GameState>, defId: string, isPlayer: boolean): RegionState {
  const def = REGION_BY_ID[defId];
  const buildings = def.baseBuildings.map((id, i) => ({
    uid: `${defId}-${id}-${i}`,
    defId: id,
    level: 1,
    builtDay: 0,
    condition: 100,
  }));
  const baseEffect: Record<string, number> = {};
  for (const b of buildings) {
    const bd = BUILDING_BY_ID[b.defId];
    if (!bd) continue;
    for (const [k, v] of Object.entries(bd.effect)) {
      if (typeof v === 'number') baseEffect[k] = (baseEffect[k] ?? 0) + v;
    }
  }
  const slotsFromBase = buildings.reduce((s, b) => s + (BUILDING_BY_ID[b.defId]?.slots ?? 1), 0);
  const infra = { ...def.infra };
  const baseInfra = infraScoreFromGrades(infra, defId);
  void game;
  return {
    id: def.id,
    defId: def.id,
    isPlayer,
    pop: def.pop,
    popHistory: [def.pop],
    housing: def.housing,
    base: {
      economy: def.index.economy,
      safety: def.index.safety,
      env: def.index.env,
      tourism: def.index.tourism,
      chaos: def.index.chaos,
      happiness: def.index.happiness,
      humanCapital: 0,
      culture: 50,
      infra: baseInfra,
    },
    baseEffect,
    infra,
    economy: def.index.economy,
    safety: def.index.safety,
    env: def.index.env,
    tourism: def.index.tourism,
    chaos: def.index.chaos,
    happiness: def.index.happiness,
    culture: 50,
    welfare: 50,
    humanCapital: 100,
    cash: def.cash,
    debt: 0,
    credit: 'AAA',
    monthlyIncome: def.income,
    monthlyCost: 0,
    netHistory: [],
    incomeParts: { tax: 0, subsidy: 0, tourism: 0, utility: 0, trade: 0 },
    costParts: { upkeep: 0, staff: 0, interest: 0, policy: 0, admin: 0 },
    slotsTotal: slotsFromBase + def.freeSlots,
    buildings,
    constructions: [],
    support: { ...def.support },
    mayor: {
      partyId: 'indep',
      name: '—',
      approval: 55,
      termStart: 0,
      termEnd: 0,
    },
    modifiers: [],
    companies: [],
    unemployment: 4.2,
    prices: 2.0,
    corruption: 0,
    aiFocus: '',
  };
}

function infraScoreFromGrades(grades: Record<string, number>, defId: string): number {
  const weights: Record<string, number> = {
    road: 0.2, rail: 0.14, port: 0.1, air: 0.08, power: 0.14,
    water: 0.1, telecom: 0.12, medical: 0.06, edu: 0.06,
  };
  let sum = 0;
  for (const [k, w] of Object.entries(weights)) {
    let g = grades[k] ?? 0;
    if (k === 'port' && g === 0 && ['seoul', 'sejong', 'chungbuk', 'gyeongbuk', 'jeonbuk'].includes(defId)) g = 0;
    sum += w * (g / 3);
  }
  return 100 * sum;
}

export function setupGame(opts: StartOptions): GameState {
  const rng = new Rng(opts.seed >>> 0);
  const parties: PartyState[] = PARTY_DEFS.map(makePartyState);

  // 청년당 이념 확정 (½ 확률)
  const youthProgressive = opts.seed % 2 === 0;
  const youth = parties.find((p) => p.id === 'youth')!;
  youth.block = youthProgressive ? 'progressive' : 'conservative';
  youth.axis = youthProgressive
    ? { economy: -1, society: -1, environment: 1, security: 0 }
    : { economy: 1, society: 1, environment: 0, security: 1 };
  youth.support = 11;
  const baseParty = parties.find((p) => p.id === (youthProgressive ? 'minsa' : 'yusu'))!;
  baseParty.support -= 2;

  // 창당
  if (opts.partyId === CUSTOM_PARTY_ID && opts.customParty) {
    const profile = customPartyProfile(opts.customParty.baseSupport);
    const ideologyName = opts.customParty.name.replace(/당$/, '') + '당';
    parties.push({
      id: CUSTOM_PARTY_ID,
      name: ideologyName,
      short: '창당',
      block: opts.customParty.block,
      axis: { economy: opts.customParty.block === 'progressive' ? -1 : 1, society: opts.customParty.block === 'progressive' ? -1 : 1, environment: 1, security: 0 },
      color: PARTY_COLOR.custom,
      support: opts.customParty.baseSupport,
      corruption: profile.corruption,
      funds: profile.funds,
      organization: 25,
      factionSupport: 75,
      isRuling: false,
      isPlayer: true,
      seats: 0,
    });
    // 기존 정당에서 지지율을 빌려온다
    const totalBase = parties.filter((p) => p.id !== CUSTOM_PARTY_ID).reduce((s, p) => s + p.support, 0);
    for (const p of parties) {
      if (p.id === CUSTOM_PARTY_ID) continue;
      p.support = Math.max(1, p.support - (p.support / totalBase) * opts.customParty.baseSupport);
    }
  }

  // 여당 효과
  const ruling = rulingEffect(opts.rulingPartyId);
  for (const p of parties) {
    p.isRuling = p.id === opts.rulingPartyId;
    const shift = (ruling.supportShift as Record<string, number>)[p.id];
    if (shift) p.support += shift;
    const corr = (ruling.corruption as Record<string, number>)[p.id];
    if (corr !== undefined) p.corruption = corr;
    p.isPlayer = p.id === opts.partyId;
  }

  // 전국 지지율 정규화
  const totalSupport = parties.reduce((s, p) => s + p.support, 0);
  for (const p of parties) p.support = (p.support / totalSupport) * 100;

  const difficulty = DIFFICULTY[opts.difficulty];

  // 권역
  const regions: RegionState[] = REGION_DEFS.map((def) => makeRegion({}, def.id, def.id === opts.regionId));
  for (const r of regions) {
    const def = REGION_BY_ID[r.defId];
    // AI 시장/도지사 — 최고 지지 정당
    const sorted = Object.entries(r.support).sort((a, b) => b[1] - a[1]);
    const mayorParty = sorted[0][0];
    r.mayor = {
      partyId: mayorParty,
      name: r.isPlayer
        ? opts.characterName
        : `${rng.pick(['김', '이', '박', '최', '정', '강', '조', '윤'])}${rng.pick(['민준', '서연', '도현', '지우', '태호', '예린', '재현', '하윤', '성민', '나연'])}`,
      approval: 55,
      termStart: -360,
      termEnd: absoluteFromDate(2030, 6, 5),
    };
    if (r.isPlayer) {
      r.mayor.partyId = opts.partyId;
      r.mayor.name = opts.characterName;
    }
    // 창당 정당은 지역 지지율에 추가
    if (opts.partyId === CUSTOM_PARTY_ID && opts.customParty) {
      const base = opts.customParty.baseSupport;
      const totalRegion = Object.values(r.support).reduce((s, v) => s + v, 0);
      for (const k of Object.keys(r.support)) r.support[k] = (r.support[k] / totalRegion) * (100 - base);
      r.support[CUSTOM_PARTY_ID] = base;
    }
    r.cash = Math.round(r.cash * (r.isPlayer ? difficulty.cash : 1));
    r.incomeParts = { tax: 0, subsidy: 0, tourism: 0, utility: 0, trade: 0 };
    r.costParts = { upkeep: 0, staff: 0, interest: 0, policy: 0, admin: 0 };
    r.corruption = r.isPlayer ? 0 : 0;
    void def;
  }

  // 플레이어
  const customProfile = opts.customParty ? customPartyProfile(opts.customParty.baseSupport) : null;
  const playerRegionState = regions.find((r) => r.isPlayer)!;
  let awareness = opts.partyId === CUSTOM_PARTY_ID ? customProfile?.awareness ?? 25 : 55;
  if (opts.age < 40) awareness -= 10;
  if (opts.age >= 55) awareness += 10;
  const drive = opts.background === 'bureaucrat' ? 62 : opts.background === 'business' ? 55 : 66;
  const player: PlayerState = {
    name: opts.characterName,
    age: opts.age,
    gender: opts.gender,
    background: opts.background,
    partyId: opts.partyId,
    regionId: opts.regionId,
    awareness: clamp(awareness, 5, 95),
    approval: clamp((playerRegionState.support[opts.partyId] ?? 20) + 8, 5, 95),
    integrity: 60,
    drive,
    localBase: 55,
    politicalCapital: 30,
    isIncumbent: true,
    isPresident: false,
    trust: 0,
    performanceScore: 0,
    termStartDay: -360,
    fraudWins: 0,
    scandals: 0,
    presidentialTerms: 0,
    legacyNews: [],
  };
  playerRegionState.isPlayer = true;

  // 배경 효과
  if (opts.background === 'bureaucrat') {
    playerRegionState.modifiers.push({ id: 'bg-bureaucrat', label: '행정관료 출신: 건설비 -8%', daysLeft: 99999, effect: {}, source: 'background' });
  } else if (opts.background === 'business') {
    playerRegionState.modifiers.push({ id: 'bg-business', label: '기업인 출신: 세입 +6%', daysLeft: 99999, effect: {}, source: 'background' });
    const pp = parties.find((p) => p.id === opts.partyId);
    if (pp) pp.corruption = clamp(pp.corruption + 5, 0, 100);
  } else {
    playerRegionState.modifiers.push({ id: 'bg-activist', label: '시민운동가 출신: 정치자본 +2/월', daysLeft: 99999, effect: {}, source: 'background' });
  }

  playerRegionState.mayor = {
    partyId: opts.partyId,
    name: opts.characterName,
    approval: player.approval,
    termStart: -360,
    termEnd: absoluteFromDate(2030, 6, 5),
  };

  const world: WorldIndices = {
    economy: 100, fx: 100, oil: 100, rate: 3.0, tariff: 20, shipping: 100, tourist: 100, geopolitics: 25,
  };

  const elections = ELECTION_SCHEDULE.map((e) => ({
    kind: e.kind,
    dateDay: absoluteFromDate(e.y, e.m, e.d),
    regionId: opts.regionId,
  }));

  const game: GameState = {
    version: 1,
    seed: opts.seed >>> 0,
    label: `${opts.characterName} · ${partyName(parties, opts.partyId)} · ${REGION_BY_ID[opts.regionId].short}`,
    difficulty: opts.difficulty,
    absoluteDay: 0,
    date: dateFromAbsolute(0),
    speed: 1,
    paused: true,
    player,
    parties,
    regions,
    world: { indices: world, active: [] },
    news: [],
    pending: [],
    hand: Array<string | null>(HAND_SIZE).fill(null),
    handAges: Array<number>(HAND_SIZE).fill(0),
    deck: [],
    policyCooldowns: {},
    elections,
    electionHistory: [],
    monthly: [],
    achievements: [],
    ended: false,
    stats: { buildingsBuilt: 0, companiesAttracted: 0, scandals: 0, monthsDeficit: 0, fraudTriggered: 0 },
    crisis: { months: 0, severity: 0, lastAttemptDay: -9999, attempts: 0, survived: 0, removed: 0 },
    autoPauseRules: {
      decisions: true,
      company: true,
      disaster: true,
      election: true,
      corruption80: true,
      deficit: true,
    },
    createdAt: Date.now(),
  };

  // 초기 덱
  game.deck = rng.shuffle(POLICY_DEFS.filter((p) => !p.presidentialOnly).map((p) => p.id));
  drawCards(game, 3);

  // 초기 정산 (재정/지수 1회 계산)
  for (const r of regions) {
    recalcBudget(game, r);
    updateIndices(game, r);
    r.humanCapital = humanCapital(r);
  }

  addNews(game, 'normal', `2027년 6월 1일 — ${REGION_BY_ID[opts.regionId].name} ${opts.characterName} ${partyName(parties, opts.partyId)} 후보, ${REGION_BY_ID[opts.regionId].short} 시장 취임.`);
  addNews(game, 'politics', `여당 ${parties.find((p) => p.isRuling)?.name} 출범 · ${REGION_BY_ID[opts.regionId].short} 시장은 ${parties.find((p) => p.id === opts.partyId)?.name} 소속.`);
  addNews(game, 'world', '세계 경제지수 100, 유가·환율 안정세. 첫 지방선거는 2030년 6월 5일.');

  return game;
}

function partyName(parties: PartyState[], id: string): string {
  return parties.find((p) => p.id === id)?.name ?? '무소속';
}

// ─────────────────────────────────────────────────────────────
// 뉴스·카드
// ─────────────────────────────────────────────────────────────

let newsSeq = 0;
export function addNews(game: GameState, tone: NewsTone, text: string) {
  const date = formatDate(dateFromAbsolute(game.absoluteDay));
  game.news.unshift({ id: `n${game.absoluteDay}-${newsSeq++}`, day: game.absoluteDay, date, tone, text });
  if (game.news.length > 200) game.news.length = 200;
}

export function normalizeHand(game: GameState) {
  const hand = Array.isArray(game.hand) ? game.hand.slice(0, HAND_SIZE) : [];
  while (hand.length < HAND_SIZE) hand.push(null);
  game.hand = hand.map((h) => (typeof h === 'string' && h.length > 0 ? h : null));
  const ages = Array.isArray(game.handAges) ? game.handAges.slice(0, HAND_SIZE) : [];
  while (ages.length < HAND_SIZE) ages.push(0);
  game.handAges = ages.map((a) => (Number.isFinite(a) ? a : 0));
}

/** 카드가 들어갈 슬롯 — 빈 슬롯 우선, 손패가 꽉 찼으면 가장 오래된 슬롯을 교체한다. */
function slotForNewCard(game: GameState): number {
  normalizeHand(game);
  const empty = game.hand.indexOf(null);
  if (empty >= 0) return empty;
  let oldest = 0;
  for (let i = 1; i < HAND_SIZE; i++) if (game.handAges[i] < game.handAges[oldest]) oldest = i;
  return oldest;
}

export function drawCards(game: GameState, n: number) {
  for (let i = 0; i < n; i++) {
    if (game.deck.length === 0) {
      const inHand = new Set(game.hand.filter((h): h is string => !!h));
      game.deck = new Rng(hashSeed(game.seed, game.absoluteDay, 91)).shuffle(
        POLICY_DEFS.filter((p) => !p.presidentialOnly && !inHand.has(p.id)).map((p) => p.id),
      );
    }
    const id = game.deck.shift();
    if (!id) break;
    const slot = slotForNewCard(game);
    game.hand[slot] = id;
    game.handAges[slot] = game.absoluteDay;
  }
}

/** 손패를 통째로 새로 뽑는다 (덱 재구성). */
export function reshuffleHand(game: GameState, n = 3) {
  game.hand = Array<string | null>(HAND_SIZE).fill(null);
  game.handAges = Array<number>(HAND_SIZE).fill(0);
  drawCards(game, n);
}

/**
 * 예전 세이브 호환 마이그레이션
 * - 5슬롯 손패로 재정렬
 * - 업그레이드 공사의 대상 건물 uid 복원 (이전 버전은 c.uid 에 'up-<건물uid>-<날짜>' 만 저장)
 * - 부지 최대치는 권역 정의값으로 고정
 */
export function migrateGame(game: GameState) {
  normalizeHand(game);
  game.crisis = game.crisis ?? { months: 0, severity: 0, lastAttemptDay: -9999, attempts: 0, survived: 0, removed: 0 };
  for (const r of game.regions) {
    const cp = r.costParts ?? ({} as RegionState['costParts']);
    r.costParts = {
      upkeep: cp.upkeep ?? 0,
      staff: cp.staff ?? 0,
      admin: cp.admin ?? 0,
      interest: cp.interest ?? 0,
      policy: cp.policy ?? 0,
    };
    r.constructions = r.constructions ?? [];
    for (const c of r.constructions) {
      if (c.kind === 'upgrade' && !c.targetUid) {
        const m = /^up-(.+)-(\d+)$/.exec(c.uid);
        if (m) c.targetUid = m[1];
      }
    }
    r.slotsTotal = slotsTotalOf(r);
  }
  return game;
}

// ─────────────────────────────────────────────────────────────
// 일 단위 틱
// ─────────────────────────────────────────────────────────────

export interface DayResult {
  newMonth: boolean;
  newYear: boolean;
  autoPaused: boolean;
}

export function advanceDay(game: GameState): DayResult {
  game.absoluteDay += 1;
  game.date = dateFromAbsolute(game.absoluteDay);
  const abs = game.absoluteDay;
  const daily = new Rng(hashSeed(game.seed, abs, 1));
  let autoPaused = false;

  // 지속 효과·공기 진행
  for (const r of game.regions) {
    tickConstructions(game, r, daily);
    for (const m of r.modifiers) m.daysLeft -= 1;
    r.modifiers = r.modifiers.filter((m) => m.daysLeft > 0);
    for (const c of r.companies) if (c.stage === 'building') c.daysLeft -= 1;
  }

  // 국제정세 지속
  tickWorldEvents(game, abs);

  // AI 주간 결정 (매주 7일)
  if (abs % 7 === 0) {
    for (const r of game.regions) {
      if (r.isPlayer) continue;
      const aiRng = new Rng(hashSeed(game.seed, abs, 7, regionIndex(r)));
      const defId = aiWeekly(game, r, aiRng);
      if (defId) {
        const res = startConstruction(game, r, defId);
        if (res.ok) r.aiFocus = BUILDING_BY_ID[defId].name;
      } else if (r.cash > Math.max(240, r.monthlyCost * 5)) {
        // 여유 자금이 넘치는 AI 도시는 신축 대신 증축으로 돈을 쓴다
        const candidates = r.buildings.filter(
          (b) => b.level < 3 && !r.constructions.some((c) => c.kind === 'upgrade' && (c.targetUid ?? c.uid) === b.uid),
        );
        if (candidates.length > 0) {
          const pick = candidates[aiRng.int(0, candidates.length - 1)];
          const up = upgradeBuilding(game, r, pick.uid);
          if (up.ok) r.aiFocus = `${BUILDING_BY_ID[pick.defId].name} 증축`;
        }
      }
    }
    drawCards(game, 1);
  }

  // 선거 단계
  const electionPaused = tickElections(game, abs, daily);
  if (electionPaused) autoPaused = true;

  // 월간 정산
  let newMonth = false;
  let newYear = false;
  if (abs % 30 === 0) {
    runMonthly(game);
    newMonth = true;
    drawCards(game, 2);
  }
  if (abs % 360 === 0) {
    newYear = true;
    game.player.age += 1;
  }

  // 일일 무작위 이벤트 (플레이어 도시)
  if (!game.pending.some((p) => p.pauseGame)) {
    const trigger = dailyEventCheck(game, daily);
    if (trigger) autoPaused = true;
  }

  if (autoPaused && game.autoPauseRules.decisions) game.paused = true;

  checkAchievements(game);
  return { newMonth, newYear, autoPaused };
}

function regionIndex(r: RegionState): number {
  return REGION_DEFS.findIndex((d) => d.id === r.defId);
}

function tickConstructions(game: GameState, r: RegionState, rng: Rng) {
  const done: Construction[] = [];
  for (const c of r.constructions) {
    c.daysLeft -= 1;
    if (c.daysLeft <= 0) done.push(c);
  }
  for (const c of done) {
    r.constructions = r.constructions.filter((x) => x.uid !== c.uid);
    const def = BUILDING_BY_ID[c.defId];
    if (!def) continue;
    if (c.kind === 'build') {
      r.buildings.push({ uid: c.uid, defId: c.defId, level: 1, builtDay: game.absoluteDay, condition: 100 });
      game.stats.buildingsBuilt += 1;
      if (r.isPlayer) {
        game.player.approval = clamp(game.player.approval + 0.3 + (def.cost > 300 ? 0.4 : 0.1), 5, 95);
      }
      addNews(game, 'normal', `${shortOf(r)} ${def.name} 완공.`);
      if (def.effect.housing) r.housing += def.effect.housing;
    } else {
      const targetUid = c.targetUid ?? c.uid;
      const b = r.buildings.find((x) => x.uid === targetUid);
      if (b) {
        b.level = Math.max(b.level, c.targetLevel);
        addNews(game, 'normal', `${shortOf(r)} ${def.name} Lv.${b.level} 업그레이드 완료.`);
      }
    }
  }
  // 노후화
  for (const b of r.buildings) {
    const age = game.absoluteDay - b.builtDay;
    if (age > 3600 && game.absoluteDay % 360 === 0) b.condition = clamp(b.condition - 4, 0, 100);
  }
  void rng;
}

function shortOf(r: RegionState): string {
  return REGION_BY_ID[r.defId]?.short ?? r.id;
}

function tickWorldEvents(game: GameState, abs: number) {
  game.world.active = game.world.active.filter((e) => e.endDay > abs);
  const rng = new Rng(hashSeed(game.seed, abs, 3));
  for (const def of WORLD_EVENTS) {
    const already = game.world.active.some((e) => e.id === def.id);
    if (already) continue;
    const p = def.annualChance / 360 * DIFFICULTY[game.difficulty].event;
    if (rng.chance(p)) activateWorldEvent(game, def.id);
  }
  // 세계지수 평균 회귀 (월 1회)
  if (abs % 30 === 0) {
    const w = game.world.indices;
    const base: Record<string, number> = { economy: 100, fx: 100, oil: 100, rate: 60, tariff: 20, shipping: 100, tourist: 100, geopolitics: 25 };
    for (const k of Object.keys(w) as (keyof WorldIndices)[]) {
      const target = k === 'rate' ? 60 : base[k];
      const drift = k === 'rate' ? 0.06 * (3.0 - w[k]) : 0.06 * (100 - w[k]);
      const noise = rng.range(-2.5, 2.5);
      w[k] = clamp(w[k] + drift + noise, k === 'rate' ? 0.5 : 40, k === 'rate' ? 12 : 200);
      void target;
    }
  }
}

export function activateWorldEvent(game: GameState, id: string) {
  const def = WORLD_EVENT_BY_ID[id];
  if (!def) return;
  const abs = game.absoluteDay;
  const active: ActiveWorldEvent = { id, startDay: abs, endDay: abs + def.days, applied: true };
  game.world.active.push(active);
  for (const [k, v] of Object.entries(def.indexDelta)) {
    const key = k as keyof WorldIndices;
    game.world.indices[key] = clamp(game.world.indices[key] + (v ?? 0), 0.5, 300);
  }
  // 권역별 파급
  const months = Math.max(1, def.days / 30);
  for (const r of game.regions) {
    const tags = REGION_BY_ID[r.defId].tags;
    // 태그 배율 — 수혜 태그는 효과를 키우고, 피해 태그는 부호를 뒤집어 손실로 만든다.
    let boost = 0;
    let harm = 0;
    for (const [tag, m] of Object.entries(def.benefitTags)) {
      if (tag === '*' || tags.includes(tag)) boost = Math.max(boost, m);
    }
    for (const [tag, m] of Object.entries(def.harmTags)) {
      if (tag === '*' || tags.includes(tag)) harm = Math.max(harm, m);
    }
    const scaled = (base: number) => {
      const net = boost - harm;
      if (net > 0.001) return Math.abs(base) * net;
      if (net < -0.001) return -Math.abs(base) * Math.abs(net);
      return base * 0.6;
    };
    if (def.regionEconomy) {
      r.modifiers.push({
        id: `we-${id}`,
        label: def.name,
        daysLeft: def.days,
        effect: { economy: scaled(def.regionEconomy) / months },
        source: 'world',
      });
    }
    if (def.regionTourism) {
      r.modifiers.push({
        id: `wet-${id}`,
        label: def.name,
        daysLeft: def.days,
        effect: { tourism: scaled(def.regionTourism) / months },
        source: 'world',
      });
    }
  }
  const sign = def.tone === 'boom' ? 'good' : def.tone === 'crisis' ? 'bad' : 'world';
  addNews(game, sign as NewsTone, `[국제] ${def.name} — ${def.hint}`);
}

/** 매일 발생할 수 있는 사건 (시민 이벤트·기업 제안·스캔들) */
function dailyEventCheck(game: GameState, rng: Rng): boolean {
  const r = game.regions.find((x) => x.id === game.player.regionId)!;
  const diff = DIFFICULTY[game.difficulty].event;

  // 스캔들 (월 1회 판정 → 매월 정산에서 처리)
  // 기업 제안 (월 1회)
  if (game.absoluteDay % 30 === 0 && rng.chance(0.18) && !game.pending.some((p) => p.kind === 'company')) {
    const company = pickCompany(game, r, rng);
    if (company) {
      game.pending.push({
        uid: `co-${game.absoluteDay}`,
        kind: 'company',
        defId: company,
        title: `${COMPANY_BY_ID[company].name} 유치 제안`,
        body: `${companyName(company)}가 ${shortOf(r)}에 투자를 검토 중입니다. 인센티브를 제시해 유치를 확정할 수 있습니다.`,
        choices: [
          { label: '적극 유치', desc: '세제 감면 + 부지 무상 (부패 +8, 점수 +14)' },
          { label: '표준 협상', desc: '세금 3년 감면 (부패 +3, 점수 +4)' },
          { label: '거절', desc: '제안을 반려합니다' },
        ],
        createdDay: game.absoluteDay,
        regionId: r.id,
        pauseGame: true,
        meta: { company },
      });
      return true;
    }
  }

  // 시민 이벤트
  if (rng.chance(0.03 * diff)) {
    const ev = pickCitizenEvent(game, r, rng);
    if (ev) {
      const def = CITIZEN_EVENT_BY_ID[ev];
      const isDisaster = ['C04', 'C05', 'C06', 'C07', 'C08'].includes(ev);
      game.pending.push({
        uid: `ev-${game.absoluteDay}-${ev}`,
        kind: 'citizen',
        defId: ev,
        title: def.name,
        body: `${shortOf(r)} — ${def.name} 발생. 대응을 선택하세요.`,
        choices: def.choices.map((c) => ({ label: c.label, desc: c.desc })),
        createdDay: game.absoluteDay,
        regionId: r.id,
        pauseGame: true,
        meta: { disaster: isDisaster ? 1 : 0 },
      });
      return isDisaster;
    }
  }
  return false;
}

function companyName(id: string): string {
  return COMPANY_BY_ID[id]?.name ?? id;
}

function pickCompany(game: GameState, r: RegionState, rng: Rng): string | null {
  const tags = REGION_BY_ID[r.defId].tags;
  const candidates = Object.values(COMPANY_BY_ID).filter((c) => {
    if (!c.reqTags || c.reqTags.length === 0) return true;
    return c.reqTags.some((t) => tags.includes(t) || t === r.defId);
  });
  if (candidates.length === 0) return null;
  return rng.pick(candidates).id;
}

function pickCitizenEvent(game: GameState, r: RegionState, rng: Rng): string | null {
  const tags = REGION_BY_ID[r.defId].tags;
  const party = game.parties.find((p) => p.id === game.player.partyId);
  const pool = CITIZEN_EVENTS.filter((e) => {
    const c = e.condition;
    if (c.tags && !c.tags.some((t) => tags.includes(t))) return false;
    if (c.popMin !== undefined && r.pop < c.popMin) return false;
    if (c.chaosMin !== undefined && r.chaos < c.chaosMin) return false;
    if (c.envMax !== undefined && r.env > c.envMax) return false;
    if (c.corruptionMin !== undefined && (party?.corruption ?? 0) < c.corruptionMin) return false;
    return true;
  });
  if (pool.length === 0) return null;
  const weighted: string[] = [];
  for (const e of pool) {
    const n = Math.max(1, Math.round(e.weight * 3));
    for (let i = 0; i < n; i++) weighted.push(e.id);
  }
  return rng.pick(weighted);
}

// ─────────────────────────────────────────────────────────────
// 월간 정산 (기획서 3.2 틱 순서)
// ─────────────────────────────────────────────────────────────

export function runMonthly(game: GameState) {
  const abs = game.absoluteDay;
  const rng = new Rng(hashSeed(game.seed, abs, 30));

  // ① 재정
  for (const r of game.regions) {
    recalcBudget(game, r);
    const net = r.monthlyIncome - r.monthlyCost;
    r.cash += net;
    r.netHistory.push(Number(net.toFixed(1)));
    if (r.netHistory.length > 120) r.netHistory.shift();

    if (r.cash < 0) {
      const loan = Math.ceil((-r.cash + 50) / 50) * 50;
      r.cash += loan;
      r.debt += loan;
      if (r.isPlayer) addNews(game, 'bad', `긴급 지방채 ${loan}억 자동 발행. 부채 ${Math.round(r.debt)}억.`);
    }
    const credit = creditOf(r.debt, r.monthlyIncome * 12);
    r.credit = credit.grade;
    if (net < 0) {
      r.unemployment = clamp(r.unemployment, 0, 20);
      if (r.isPlayer) game.stats.monthsDeficit += 1;
    } else if (r.isPlayer) game.stats.monthsDeficit = 0;
  }

  // ② 지수·인구
  for (const r of game.regions) {
    updateIndices(game, r);
    updatePopulation(game, r);
    r.humanCapital = humanCapital(r);
    // 최대 슬롯은 권역 정의값(기본 건물 + 여유분)으로 고정 — 사용량은 절대 최대치를 넘지 않는다
    r.slotsTotal = slotsTotalOf(r);
  }
  migratePopulation(game);

  // ③ 기업
  updateCompanies(game, rng);

  // ④ 지지율·승인도
  updateSupport(game);

  // ⑤ 부패도
  updateCorruption(game);

  // ⑤-2 재정·부패·도시 파탄 위기 → 지지율 압박과 탄핵/불신임
  const crisis = evaluateCrisis(game);
  applyCrisisPressure(game, crisis);
  maybeImpeachment(game, crisis);

  // ⑥ 스캔들
  maybeScandal(game, rng);

  // ⑦ 월간 리포트
  const pr = game.regions.find((r) => r.id === game.player.regionId)!;
  game.monthly.push({
    day: abs,
    label: `${game.date.year}.${String(game.date.month).padStart(2, '0')}`,
    income: Math.round(pr.monthlyIncome),
    cost: Math.round(pr.monthlyCost),
    net: Math.round(pr.monthlyIncome - pr.monthlyCost),
    cash: Math.round(pr.cash),
    pop: Number(pr.pop.toFixed(1)),
    approval: Math.round(game.player.approval * 10) / 10,
    economy: Math.round(pr.economy * 10) / 10,
    chaos: Math.round(pr.chaos * 10) / 10,
    corruption: Math.round((game.parties.find((p) => p.id === game.player.partyId)?.corruption ?? 0) * 10) / 10,
  });
  if (game.monthly.length > 240) game.monthly.shift();

  // ⑧ 여론조사 (격주)
  if (abs % 60 === 0) {
    const polls = game.parties
      .slice()
      .sort((a, b) => b.support - a.support)
      .slice(0, 3)
      .map((p) => `${p.name} ${p.support.toFixed(1)}%`)
      .join(' · ');
    addNews(game, 'politics', `[여론조사] ${polls}`);
  }

  // 정치자본 회복
  const player = game.player;
  const party = game.parties.find((p) => p.id === player.partyId);
  const region = game.regions.find((r) => r.id === player.regionId)!;
  const gain =
    1.5 + region.support[player.partyId] / 10 + (party?.organization ?? 40) / 50 - (party?.corruption ?? 20) / 50;
  player.politicalCapital = clamp(player.politicalCapital + gain + (region.modifiers.some((m) => m.id === 'bg-activist') ? 2 : 0), 0, 100);

  // 당내 지지도 완만한 회복 — 시장 지지율과 청렴도에 따라 당 안에서의 입지가 회복된다
  if (party) {
    const fTarget = clamp(50 + (player.approval - 45) * 0.3 + (party.corruption < 40 ? 6 : 0), 25, 80);
    party.factionSupport = clamp(party.factionSupport + clamp(0.15 * (fTarget - party.factionSupport), -1, 1.2), 0, 100);
  }

  // 성과 점수
  updatePerformance(game, region);

  // 자동 저장 신호 없음(스토어에서 처리)
}

export function recalcBudget(game: GameState, r: RegionState) {
  const inc = computeIncome(game, r);
  const cost = computeCost(game, r);
  r.incomeParts = { tax: inc.tax, subsidy: inc.subsidy, tourism: inc.tourism, utility: inc.utility, trade: inc.trade };
  r.costParts = { upkeep: cost.upkeep, staff: cost.staff, admin: cost.admin, interest: cost.interest, policy: cost.policy };
  r.monthlyIncome = inc.total;
  r.monthlyCost = cost.total;
}

function updateCompanies(game: GameState, rng: Rng) {
  for (const r of game.regions) {
    for (const c of r.companies) {
      if (c.stage === 'building') {
        c.daysLeft -= 30;
        if (c.daysLeft <= 0) {
          c.stage = 'operating';
          if (r.isPlayer) addNews(game, 'company', `${COMPANY_BY_ID[c.companyId].name} 가동 시작. 세수 +${c.tax}억/월`);
        }
        continue;
      }
      if (c.stage === 'operating') {
        // 이탈 조건 (간단 판정)
        const def = COMPANY_BY_ID[c.companyId];
        let violating = false;
        if (def) {
          if (r.env < 45 && def.exit.includes('환경')) violating = true;
          if (r.chaos > 50) violating = true;
          if (game.parties.find((p) => p.id === r.mayor.partyId)!.corruption > 70) violating = true;
        }
        c.monthsViolating = violating ? c.monthsViolating + 1 : 0;
        if (c.monthsViolating >= 3) {
          r.companies = r.companies.filter((x) => x.uid !== c.uid);
          if (r.isPlayer) {
            addNews(game, 'bad', `${def?.name ?? '기업'} 이탈. 세수 -${c.tax}억/월, 지지율 타격.`);
            game.player.approval = clamp(game.player.approval - 4, 5, 95);
          }
        }
      }
    }
    void rng;
  }
}

export function updateSupport(game: GameState) {
  const rng = new Rng(hashSeed(game.seed, game.absoluteDay, 30, 4));
  const player = game.player;
  const ruling = game.parties.find((p) => p.isRuling);
  const rulingSupport = ruling?.support ?? 30;

  for (const r of game.regions) {
    const def = REGION_BY_ID[r.defId];
    let sum = 0;
    for (const p of game.parties) {
      const base = (def.support as Record<string, number>)[p.id] ?? (p.id === CUSTOM_PARTY_ID ? 0.5 : 4);
      const cur = r.support[p.id] ?? base;
      // 구조적 지지 = 권역 성향(55%) + 전국 흐름(45%) — 전국 지지가 흔들리면 권역도 같이 움직인다
      let target = base * 0.55 + p.support * 0.45;

      // 집권(시장) 정당은 도시 성과에 직접 반응한다
      if (p.id === r.mayor.partyId) {
        target += 0.5 * (r.happiness - r.base.happiness);
        target += 0.3 * (r.economy - r.base.economy);
        target += 0.22 * (r.safety - r.base.safety);
        target += 0.12 * (r.tourism - r.base.tourism);
        target -= 0.6 * Math.max(0, r.chaos - r.base.chaos);
      }

      // 내 당: 시장 지지율·임기 성과가 그대로 반영된다
      if (p.id === player.partyId && r.isPlayer) {
        target += 0.18 * (player.approval - 45);
        target += 0.03 * (player.performanceScore - 40);
      }

      // 부패도 페널티/보너스
      target += corruptionTier(p.corruption).support;

      // 여당 프리미엄·야당 반사이익
      if (p.isRuling) target += 0.8;
      else target += Math.max(0, rulingSupport - 32) * 0.04;

      // 매달 여론 잡음 (같은 시드·같은 달이면 항상 같은 값)
      target += rng.range(-1.5, 1.5);

      const step = clamp(0.4 * (target - cur), -5, 5);
      r.support[p.id] = Math.max(0.3, cur + step);
      sum += r.support[p.id];
    }
    const total = Math.max(1, sum);
    for (const p of game.parties) r.support[p.id] = (r.support[p.id] / total) * 100;
  }
  // 전국 지지율 (인구 가중)
  const totalPop = game.regions.reduce((s, r) => s + r.pop, 0);
  for (const p of game.parties) {
    let s = 0;
    for (const r of game.regions) s += (r.support[p.id] ?? 0) * r.pop;
    p.support = s / Math.max(1, totalPop);
    p.seats = Math.round(p.support * 3);
  }
  // 시장 승인도·플레이어 승인도 — 목표값으로 수렴(폭주 방지)
  const pr = game.regions.find((r) => r.id === game.player.regionId)!;
  const party = game.parties.find((p) => p.id === game.player.partyId)!;
  const target =
    45 +
    0.35 * (pr.happiness - 50) +
    0.25 * (pr.economy - pr.base.economy) -
    0.3 * (pr.chaos - pr.base.chaos) +
    (game.player.isIncumbent ? 6 : 0) +
    game.player.trust * 0.2 -
    // 재정·부패·도시 파탄 위기는 지지율의 목표값 자체를 끌어내린다
    evaluateCrisis(game).severity * 5;
  const step = clamp(0.18 * (target - game.player.approval), -2.5, 2.5);
  game.player.approval = clamp(game.player.approval + step, 3, 95);
  pr.mayor.approval = game.player.approval;
  void party;
}

// ─────────────────────────────────────────────────────────────
// v1.2 — 재정·부패·도시 파탄 위기와 탄핵/불신임
// ─────────────────────────────────────────────────────────────

export interface CrisisInfo {
  /** 0=정상, 1=주의, 2=위기, 3=파탄 */
  severity: number;
  reasons: string[];
  /** 불신임 투표 통과 위험 (0~1) */
  risk: number;
}

/** 핵심 인프라(도로·전력·수도) 평균 */
export function coreInfraScore(r: RegionState): number {
  return (r.infra.road + r.infra.power + r.infra.water) / 3;
}

/** 도시 기능이 무너졌는지 — 건물이 없거나, 핵심 인프라가 바닥이거나, 주거가 인구를 크게 못 받치는 상태 */
export function isCityCollapsed(r: RegionState): boolean {
  return r.buildings.length === 0 || coreInfraScore(r) <= 1.2 || r.housing < r.pop * 0.75;
}

/** 부채·부패·혼란·도시 파탄을 점수화해 위기 단계를 산정한다 */
export function evaluateCrisis(game: GameState): CrisisInfo {
  const r = game.regions.find((x) => x.id === game.player.regionId)!;
  const party = game.parties.find((p) => p.id === game.player.partyId)!;
  const reasons: string[] = [];
  let score = 0;

  if (r.debt >= 6000) {
    reasons.push(`부채 ${Math.round(r.debt)}억`);
    score += 2;
  } else if (r.debt >= 3000) {
    reasons.push(`부채 ${Math.round(r.debt)}억`);
    score += 1.5;
  } else if (r.debt >= 1500 && r.debt > r.monthlyIncome * 12) {
    reasons.push(`부채 ${Math.round(r.debt)}억`);
    score += 0.5;
  }

  if (r.credit === 'D') {
    reasons.push('신용 D');
    score += 2;
  } else if (r.credit === 'CC' || r.credit === 'CCC') {
    reasons.push(`신용 ${r.credit}`);
    score += 1;
  }

  if (party.corruption >= 80) {
    reasons.push(`부패 ${party.corruption.toFixed(0)}`);
    score += 2;
  } else if (party.corruption >= 65) {
    score += 0.5;
  }

  if (r.chaos >= 70) {
    reasons.push(`혼란 ${r.chaos.toFixed(0)}`);
    score += 1;
  } else if (r.chaos >= 55) {
    score += 0.5;
  }

  if (isCityCollapsed(r)) {
    reasons.push('도시 기능 마비');
    score += 1.5;
  }

  const severity = score >= 4.5 ? 3 : score >= 2.5 ? 2 : score >= 1 ? 1 : 0;
  const base =
    0.3 +
    0.015 * Math.max(0, 80 - game.player.approval) +
    0.01 * Math.max(0, party.corruption - 60) +
    Math.min(0.25, r.debt / 12000) +
    Math.min(0.15, Math.max(0, r.chaos - 60) / 200);
  return { severity, reasons, risk: clamp(base, 0.2, 0.9) };
}

/** 매달 위기 단계에 따라 지지율·당 지지율을 끌어내린다 */
function applyCrisisPressure(game: GameState, info: CrisisInfo) {
  const r = game.regions.find((x) => x.id === game.player.regionId)!;
  const party = game.parties.find((p) => p.id === game.player.partyId)!;
  game.crisis.severity = info.severity;
  if (info.severity === 0 || (!game.player.isIncumbent && !game.player.isPresident)) {
    game.crisis.months = 0;
    return;
  }
  game.crisis.months += 1;
  const drop = info.severity === 3 ? 9 : info.severity === 2 ? 5 : 2;
  game.player.approval = clamp(game.player.approval - drop, 3, 95);
  r.mayor.approval = game.player.approval;
  if (r.support[party.id] !== undefined) {
    r.support[party.id] = Math.max(0.3, r.support[party.id] - drop * 0.6);
  }
  if (game.crisis.months === 1 || game.crisis.months % 3 === 0) {
    addNews(
      game,
      'bad',
      `[위기] ${info.reasons.join(' · ') || '재정 악화'} — 월 지지율 -${drop}%p. 조치가 없으면 탄핵 소추로 이어집니다.`,
    );
  }
}

/** 탄핵 소추/불신임 투표 발동 조건을 판정하고 이벤트를 띄운다 */
function maybeImpeachment(game: GameState, info: CrisisInfo) {
  if (!game.player.isIncumbent && !game.player.isPresident) return;
  if (game.pending.some((p) => p.kind === 'impeach')) return;
  if (game.absoluteDay - game.crisis.lastAttemptDay < 300) return;
  const r = game.regions.find((x) => x.id === game.player.regionId)!;
  const party = game.parties.find((p) => p.id === game.player.partyId)!;
  const approval = game.player.approval;
  const severe =
    (party.corruption >= 80 && approval < 25) ||
    (r.debt >= 3000 && r.chaos >= 55) ||
    (r.credit === 'D' && approval < 40) ||
    (info.severity >= 3 && approval < 35);
  if (!severe) return;

  game.crisis.lastAttemptDay = game.absoluteDay;
  game.crisis.attempts += 1;
  const riskPct = Math.round(info.risk * 100);
  game.pending.push({
    uid: `im-${game.absoluteDay}`,
    kind: 'impeach',
    defId: 'impeach',
    title: '탄핵 소추 · 불신임 투표',
    body:
      `국회가 ${party.name} 대표에 대한 탄핵 소토를 발의했습니다. ` +
      `${info.reasons.join(' · ')} 상태가 방치됐다는 것이 이유입니다. ` +
      `현재 지지율 ${approval.toFixed(1)}% · 통과 위험 ${riskPct}%.`,
    choices: [
      { label: '소추 수용 — 자진 사임', desc: '즉시 야인으로 돌아갑니다. 지지층 일부는 지킵니다.' },
      { label: '표결로 버티기', desc: `통과 위험 ${riskPct}%. 부결되면 지지율 -4, 혼란 +6, 부패 -3.` },
    ],
    createdDay: game.absoluteDay,
    regionId: r.id,
    pauseGame: true,
    meta: { risk: riskPct },
  });
  addNews(game, 'bad', `[속보] ${party.name} 대표 탄핵 소추 발의 — 지지율 ${approval.toFixed(1)}%, 통과 위험 ${riskPct}%.`);
}

/** 파면·자진 사임 — 집권 권한을 잃고 야인으로 돌아간다 */
export function removeFromOffice(game: GameState, cause: string): string {
  const r = game.regions.find((x) => x.id === game.player.regionId)!;
  const party = game.parties.find((p) => p.id === game.player.partyId)!;
  const wasPresident = game.player.isPresident;
  const wasMayor = game.player.isIncumbent;
  game.player.isPresident = false;
  game.player.isIncumbent = false;
  r.isPlayer = false;
  const rival = game.parties.filter((p) => p.id !== party.id).sort((a, b) => (r.support[b.id] ?? 0) - (r.support[a.id] ?? 0))[0];
  r.mayor = {
    partyId: rival?.id ?? party.id,
    name: rival ? `${rival.short} 소속 권한대행` : '직무대행',
    approval: 48,
    termStart: game.absoluteDay,
    termEnd: game.absoluteDay + 4 * 360,
  };
  game.player.approval = clamp(game.player.approval, 12, 30);
  game.player.politicalCapital = clamp(game.player.politicalCapital, 10, 30);
  party.factionSupport = clamp(party.factionSupport - 25, 0, 100);
  r.chaos = clamp(r.chaos + 10, 0, 100);
  game.crisis.removed += 1;
  game.crisis.months = 0;
  game.crisis.severity = 0;
  const lost = [wasPresident ? '대통령직' : null, wasMayor ? '시장직' : null].filter(Boolean).join('·');
  addNews(game, 'bad', `[파면] ${game.player.name}, ${cause}. ${lost || '직책'} 상실 — 야인으로 돌아갑니다.`);
  return `${cause}: ${lost || '직책'} 상실`;
}

function updateCorruption(game: GameState) {
  const playerParty = game.parties.find((p) => p.id === game.player.partyId)!;
  const pr = game.regions.find((r) => r.id === game.player.regionId)!;
  const yearsInPower = (game.absoluteDay - game.player.termStartDay) / 360;
  let delta = BALANCE.corruption.passivePerMonth;
  if (yearsInPower >= 3) delta += BALANCE.corruption.longTermPerMonth;
  delta += effectDelta(pr, 'corruptionPerYear') / 12;
  playerParty.corruption = clamp(playerParty.corruption + delta, 0, 100);

  for (const p of game.parties) {
    if (p.id === game.player.partyId) continue;
    if (p.isRuling) p.corruption = clamp(p.corruption + 0.12, 0, 100);
    else p.corruption = clamp(p.corruption + 0.03, 0, 100);
  }
}

function maybeScandal(game: GameState, rng: Rng) {
  const party = game.parties.find((p) => p.id === game.player.partyId)!;
  const pr = game.regions.find((r) => r.id === game.player.regionId)!;
  const chance = scandalChance(party.corruption, pr.chaos);
  if (!rng.chance(chance)) return;
  const roll = rng.next();
  const grade = roll < 0.55 ? '경미' : roll < 0.9 ? '중대' : '치명';
  const ranges: Record<string, [number, number]> = { 경미: [1, 3], 중대: [4, 8], 치명: [8, 12] };
  const [lo, hi] = ranges[grade];
  const loss = Math.round(rng.range(lo, hi) * 10) / 10;
  const corruptionGain = grade === '경미' ? 3 : grade === '중대' ? 6 : 12;
  game.pending.push({
    uid: `sc-${game.absoluteDay}`,
    kind: 'scandal',
    defId: grade,
    title: `${grade} 스캔들 발생`,
    body: `${party.name} 소속 인사의 비리가 보도됐습니다. 예상 지지율 하락 -${loss}%p, 부패도 +${corruptionGain}. 대응을 선택하세요.`,
    choices: [
      { label: '사과·문책', desc: '지지율 하락 절반, 부패 -2, 당내 지지 -5' },
      { label: '부인·은폐', desc: '단기 하락 없음, 30% 확률로 2배 폭발' },
      { label: '무시', desc: '지지율 하락 그대로, 혼란 +3' },
    ],
    createdDay: game.absoluteDay,
    pauseGame: true,
    meta: { loss, corruptionGain },
  });
  game.stats.scandals += 1;
  game.player.scandals += 1;
}

function updatePerformance(game: GameState, r: RegionState) {
  const hg = housingIndex(r);
  const score =
    0.25 * clamp((r.economy - 100) * 4 + 40, 0, 100) +
    0.2 * clamp((r.pop / (r.popHistory[0] || r.pop) - 1) * 400 + 40, 0, 100) +
    0.15 * r.happiness +
    0.15 * clamp(60 + (r.monthlyIncome - r.monthlyCost) * 0.2, 0, 100) +
    0.1 * r.safety +
    0.1 * r.env +
    0.05 * clamp(hg, 0, 100);
  game.player.performanceScore = clamp(score, 0, 100);
}

// ─────────────────────────────────────────────────────────────
// 액션 — 건설 / 정책 / 이벤트
// ─────────────────────────────────────────────────────────────

export function startConstruction(
  game: GameState,
  r: RegionState,
  defId: string,
  isAi = false,
): { ok: boolean; reason?: string } {
  const check = canBuild(game, r, defId);
  if (!check.ok) return check;
  const def = BUILDING_BY_ID[defId];
  const cost = buildCost(game, r, defId);
  r.cash -= cost;
  r.constructions.push({
    uid: `${r.id}-c-${game.absoluteDay}-${defId}-${r.constructions.length}`,
    defId,
    kind: 'build',
    targetLevel: 1,
    daysLeft: def.days,
    totalDays: def.days,
    paid: cost,
  });
  if (r.isPlayer) {
    const delta = def.cost > 300 ? 0.3 : 0.1;
    game.player.approval = clamp(game.player.approval + delta, 5, 95);
    addNews(game, 'normal', `${shortOf(r)} ${def.name} 착공 (${def.days}일, ${cost}억).`);
  } else if (!isAi) {
    addNews(game, 'normal', `${shortOf(r)} ${def.name} 착공.`);
  }
  return { ok: true };
}

export function cancelConstruction(game: GameState, r: RegionState, uid: string): boolean {
  const c = r.constructions.find((x) => x.uid === uid);
  if (!c) return false;
  r.constructions = r.constructions.filter((x) => x.uid !== uid);
  r.cash += c.paid * 0.5;
  return true;
}

export function upgradeBuilding(game: GameState, r: RegionState, uid: string): { ok: boolean; reason?: string } {
  const b = r.buildings.find((x) => x.uid === uid);
  if (!b) return { ok: false, reason: '건물 없음' };
  if (b.level >= 3) return { ok: false, reason: '최대 레벨' };
  const def = BUILDING_BY_ID[b.defId];
  if (!def) return { ok: false, reason: '알 수 없는 건물' };
  if (r.constructions.some((c) => c.kind === 'upgrade' && (c.targetUid ?? c.uid) === uid)) {
    return { ok: false, reason: '이미 업그레이드 공사 중' };
  }
  if (r.constructions.length >= 3) return { ok: false, reason: '동시 착공 3건 한도' };
  const cost = Math.round(buildCost(game, r, b.defId) * 0.8);
  if (r.cash < cost) return { ok: false, reason: `예산 부족 (${cost}억)` };
  r.cash -= cost;
  r.constructions.push({
    uid: `up-${uid}-${game.absoluteDay}`,
    defId: b.defId,
    kind: 'upgrade',
    targetUid: uid,
    targetLevel: b.level + 1,
    daysLeft: Math.round(def.days * 0.6),
    totalDays: Math.round(def.days * 0.6),
    paid: cost,
  });
  if (r.isPlayer) addNews(game, 'normal', `${shortOf(r)} ${def.name} Lv.${b.level + 1} 증축 착공 (${Math.round(def.days * 0.6)}일, ${cost}억).`);
  return { ok: true };
}

export function demolishBuilding(game: GameState, r: RegionState, uid: string): boolean {
  const b = r.buildings.find((x) => x.uid === uid);
  if (!b) return false;
  const def = BUILDING_BY_ID[b.defId];
  r.buildings = r.buildings.filter((x) => x.uid !== uid);
  // 진행 중인 업그레이드 공사는 철거와 함께 취소하고 투입비 50% 회수
  const pendingUpgrade = r.constructions.filter((c) => c.kind === 'upgrade' && (c.targetUid ?? c.uid) === uid);
  if (pendingUpgrade.length > 0) {
    r.constructions = r.constructions.filter((c) => !pendingUpgrade.some((p) => p.uid === c.uid));
    r.cash += pendingUpgrade.reduce((s, c) => s + c.paid * 0.5, 0);
  }
  r.cash += Math.round((def?.cost ?? 100) * 0.3 * unitCostOf(r));
  if (def?.effect.housing) r.housing = Math.max(1, r.housing - def.effect.housing);
  r.env = clamp(r.env - 2, 0, 100);
  return true;
}

export function firePolicy(game: GameState, policyId: string, targetRegionId?: string): { ok: boolean; reason?: string; message?: string } {
  const def = POLICY_BY_ID[policyId] ?? BASIC_POLICIES.find((p) => p.id === policyId);
  if (!def) return { ok: false, reason: '알 수 없는 카드' };
  if (game.policyCooldowns[policyId] !== undefined && game.policyCooldowns[policyId] > game.absoluteDay) {
    return { ok: false, reason: `쿨다운 ${game.policyCooldowns[policyId] - game.absoluteDay}일 남음` };
  }
  if (def.presidentialOnly && !game.player.isPresident) return { ok: false, reason: '대통령 전용 카드' };
  if (game.player.politicalCapital < def.pc) return { ok: false, reason: `정치자본 부족 (${def.pc} 필요)` };

  const r = game.regions.find((x) => x.id === (targetRegionId ?? game.player.regionId))!;
  if (def.cost && r.cash < def.cost) return { ok: false, reason: `예산 부족 (${def.cost}억)` };

  game.player.politicalCapital -= def.pc;
  if (def.cost) r.cash -= def.cost;
  if (def.cash) r.cash += def.cash;

  if (def.instant) applyEffect(game, r, def.instant);
  if (def.approval) game.player.approval = clamp(game.player.approval + def.approval * (game.player.trust < 0 ? 0.3 : 1), 3, 95);
  if (def.chaos) r.chaos = clamp(r.chaos + def.chaos, 0, 100);
  if (def.corruption) {
    const party = game.parties.find((p) => p.id === game.player.partyId)!;
    party.corruption = clamp(party.corruption + def.corruption, 0, 100);
  }
  if (def.perMonth && def.days) {
    r.modifiers.push({
      id: def.id,
      label: def.name,
      daysLeft: def.days,
      effect: def.perMonth,
      source: 'policy',
      monthlyCost: def.monthlyCost ?? 0,
    });
  } else if (def.monthlyCost && def.days) {
    r.modifiers.push({
      id: def.id,
      label: def.name,
      daysLeft: def.days,
      effect: {},
      source: 'policy',
      monthlyCost: def.monthlyCost,
    });
  }
  if (def.monthlyCost && def.monthlyCost > 0 && !def.days) {
    r.modifiers.push({ id: def.id, label: def.name, daysLeft: 360, effect: {}, source: 'policy', monthlyCost: def.monthlyCost });
  }
  if (!def.days && def.monthlyCost && def.monthlyCost < 0) {
    r.modifiers.push({ id: def.id, label: def.name, daysLeft: 480, effect: {}, source: 'policy', monthlyCost: def.monthlyCost });
  }

  // 대통령 카드 → 전 당 부패도
  if (def.presidentCorruption) {
    applyPresidentCorruption(game, def.presidentCorruption[0], def.presidentCorruption[1]);
  }

  game.policyCooldowns[policyId] = game.absoluteDay + def.cooldown;
  // 카드의 즉효 지지 효과를 여론에도 반영
  const supportDelta = (def.approval ?? 0) * 0.4 - (def.chaos ?? 0) * 0.3;
  if (supportDelta !== 0 && r.support[game.player.partyId] !== undefined) {
    r.support[game.player.partyId] = Math.max(0.3, r.support[game.player.partyId] + supportDelta);
  }
  const slot = game.hand.indexOf(policyId);
  if (slot >= 0) {
    game.hand[slot] = null;
    game.handAges[slot] = 0;
  }
  addNews(game, 'politics', `[정책] ${def.name} 발동. ${def.side}`);
  return { ok: true, message: `${def.name} 발동` };
}

/** 정책 카드의 전국 효과(대통령 카드)는 모든 권역에 적용 */
export function nationalCooldownLeft(game: GameState, policyId: string): number {
  return Math.max(0, (game.policyCooldowns[policyId] ?? 0) - game.absoluteDay);
}

export function fireNationalPolicy(game: GameState, policyId: string): { ok: boolean; reason?: string } {
  const def = POLICY_BY_ID[policyId];
  if (!def) return { ok: false, reason: '알 수 없는 카드' };
  if (!game.player.isPresident) return { ok: false, reason: '대통령 전용' };
  const cd = nationalCooldownLeft(game, policyId);
  if (cd > 0) return { ok: false, reason: `쿨다운 ${cd}일 남음` };
  if (game.player.politicalCapital < def.pc) return { ok: false, reason: '정치자본 부족' };
  const pr = game.regions.find((x) => x.id === game.player.regionId)!;
  if (def.cost && pr.cash < def.cost) return { ok: false, reason: `예산 부족 (${def.cost}억)` };
  game.player.politicalCapital -= def.pc;
  if (def.cost) pr.cash -= def.cost;
  for (const r of game.regions) {
    if (def.instant) applyEffect(game, r, def.instant);
    if (def.perMonth && def.days) {
      r.modifiers.push({ id: def.id, label: def.name, daysLeft: def.days, effect: def.perMonth, source: 'policy' });
    }
  }
  if (def.approval) game.player.approval = clamp(game.player.approval + def.approval, 3, 95);
  if (def.corruption) {
    const party = game.parties.find((p) => p.id === game.player.partyId)!;
    party.corruption = clamp(party.corruption + def.corruption, 0, 100);
  }
  if (def.presidentCorruption) applyPresidentCorruption(game, def.presidentCorruption[0], def.presidentCorruption[1]);
  game.policyCooldowns[policyId] = game.absoluteDay + def.cooldown;
  addNews(game, 'politics', `[대통령] ${def.name} 시행. ${def.side}`);
  return { ok: true };
}

export function applyEffect(game: GameState, r: RegionState, effect: Record<string, number | undefined> | object) {
  const e = effect as Record<string, number | undefined>;
  if (typeof e.cash === 'number') r.cash += e.cash;
  if (typeof e.economy === 'number') r.economy = clamp(r.economy + e.economy, 45, 165);
  if (typeof e.safety === 'number') r.safety = clamp(r.safety + e.safety, 0, 100);
  if (typeof e.env === 'number') r.env = clamp(r.env + e.env, 0, 100);
  if (typeof e.tourism === 'number') r.tourism = clamp(r.tourism + e.tourism, 0, 150);
  if (typeof e.chaos === 'number') r.chaos = clamp(r.chaos + e.chaos, 0, 100);
  if (typeof e.happiness === 'number') r.happiness = clamp(r.happiness + e.happiness, 0, 100);
  if (typeof e.housing === 'number') r.housing = Math.max(1, r.housing + e.housing);
  if (typeof e.medical === 'number') r.infra.medical = clamp(r.infra.medical + e.medical * 0.2, 1, 5);
  if (typeof e.edu === 'number') r.infra.edu = clamp(r.infra.edu + e.edu * 0.2, 1, 5);
  if (typeof e.culture === 'number') r.culture = clamp(r.culture + e.culture, 0, 100);
  if (typeof e.welfare === 'number') r.welfare = clamp(r.welfare + e.welfare, 0, 100);
  if (typeof e.humanCapital === 'number') r.humanCapital = clamp(r.humanCapital + e.humanCapital, 40, 220);
  if (typeof e.infra === 'object' && e.infra) {
    for (const [k, v] of Object.entries(e.infra as Record<string, number>)) {
      const key = k as keyof RegionState['infra'];
      r.infra[key] = clamp(r.infra[key] + (v ?? 0), 0, 5);
    }
  }
  if (typeof e.approval === 'number') game.player.approval = clamp(game.player.approval + e.approval, 3, 95);
  if (typeof e.corruptionPerYear === 'number') {
    const party = game.parties.find((p) => p.id === r.mayor.partyId);
    if (party) party.corruption = clamp(party.corruption + e.corruptionPerYear / 12, 0, 100);
  }
}

export function resolvePending(game: GameState, uid: string, choiceIndex: number): string {
  const p = game.pending.find((x) => x.uid === uid);
  if (!p) return '없는 이벤트';
  let message = '';
  const r = game.regions.find((x) => x.id === (p.regionId ?? game.player.regionId))!;
  const party = game.parties.find((x) => x.id === game.player.partyId)!;

  if (p.kind === 'citizen') {
    const def = CITIZEN_EVENT_BY_ID[p.defId];
    const choice = def?.choices[choiceIndex];
    if (choice) {
      applyEffect(game, r, choice.effect as Record<string, number | undefined>);
      if (def.id === 'C19') party.corruption = clamp(party.corruption + 1, 0, 100);
      message = `${def.name}: ${choice.label}`;
    }
  } else if (p.kind === 'company') {
    const company = COMPANY_BY_ID[p.defId];
    if (company && choiceIndex < 2) {
      const score = companyScore(game, r, company.id) + (choiceIndex === 0 ? 14 : 4);
      if (score >= 65 && r.cash >= (choiceIndex === 0 ? 100 : 0)) {
        if (choiceIndex === 0) {
          r.cash -= 100;
          party.corruption = clamp(party.corruption + 8, 0, 100);
        } else {
          party.corruption = clamp(party.corruption + 3, 0, 100);
        }
        r.companies.push({
          uid: `co-${company.id}-${game.absoluteDay}`,
          companyId: company.id,
          stage: 'building',
          daysLeft: 120,
          tax: company.tax,
          jobs: company.jobs,
          monthsViolating: 0,
        });
        game.stats.companiesAttracted += 1;
        game.player.politicalCapital = clamp(game.player.politicalCapital + 5, 0, 100);
        game.player.approval = clamp(game.player.approval + 3, 3, 95);
        message = `${company.name} 유치 성공 (점수 ${Math.round(score)})`;
        addNews(game, 'company', `${company.name} 유치 확정! 투자 ${company.investment}억, 세수 +${company.tax}억/월.`);
      } else {
        message = `${company.name} 유치 실패 (점수 ${Math.round(score)})`;
        addNews(game, 'bad', `${company.name} 유치 불발 — 경쟁 도시에 밀렸다.`);
      }
    } else {
      message = '제안을 거절했습니다';
    }
  } else if (p.kind === 'scandal') {
    const loss = Number(p.meta?.loss ?? 3);
    const gain = Number(p.meta?.corruptionGain ?? 3);
    if (choiceIndex === 0) {
      game.player.approval = clamp(game.player.approval - loss / 2, 3, 95);
      party.corruption = clamp(party.corruption - 2, 0, 100);
      party.factionSupport = clamp(party.factionSupport - 5, 0, 100);
      message = '사과·문책 — 피해를 절반으로 줄였다';
    } else if (choiceIndex === 1) {
      const blow = new Rng(hashSeed(game.seed, game.absoluteDay, 55)).chance(0.3);
      if (blow) {
        game.player.approval = clamp(game.player.approval - loss * 2, 3, 95);
        party.corruption = clamp(party.corruption + gain + 10, 0, 100);
        message = '은폐 실패 — 2배로 터졌다';
        addNews(game, 'bad', '스캔들 은폐 정황까지 드러나 여론이 폭발했다.');
      } else {
        message = '부인·은폐 — 단기적으로 넘겼다';
      }
    } else {
      game.player.approval = clamp(game.player.approval - loss, 3, 95);
      r.chaos = clamp(r.chaos + 3, 0, 100);
      party.corruption = clamp(party.corruption + gain, 0, 100);
      message = '무시 — 여론이 식을 때까지 버틴다';
    }
  } else if (p.kind === 'impeach') {
    const risk = clamp(Number(p.meta?.risk ?? 50) / 100, 0, 1);
    if (choiceIndex === 0) {
      message = removeFromOffice(game, '탄핵 소추 수용');
    } else {
      const roll = new Rng(hashSeed(game.seed, game.absoluteDay, 991)).next();
      if (roll < risk) {
        message = removeFromOffice(game, '불신임 투표 가결');
      } else {
        game.crisis.survived += 1;
        game.crisis.months = 0;
        game.player.approval = clamp(game.player.approval - 4, 3, 95);
        r.chaos = clamp(r.chaos + 6, 0, 100);
        party.corruption = clamp(party.corruption - 3, 0, 100);
        party.factionSupport = clamp(party.factionSupport + 5, 0, 100);
        message = '불신임 투표 부결 — 정권은 유지됐지만 상처가 남았다';
        addNews(game, 'bad', '불신임 투표가 부결됐다. 지지율 -4, 혼란 +6, 부패 -3. 재발 방지가 숙제다.');
      }
    }
  }

  game.pending = game.pending.filter((x) => x.uid !== uid);
  if (!game.pending.some((x) => x.pauseGame)) game.paused = false;
  addNews(game, 'politics', message);
  return message;
}

export function companyScore(game: GameState, r: RegionState, companyId: string): number {
  const def = COMPANY_BY_ID[companyId];
  if (!def) return 0;
  const norm = (v: number, lo: number, hi: number) => clamp((v - lo) / (hi - lo), 0, 1);
  const infra = infraScore(r);
  const hc = humanCapital(r);
  const tags = REGION_BY_ID[r.defId].tags;
  const tagFit = def.reqTags && def.reqTags.length ? (def.reqTags.some((t) => tags.includes(t) || t === r.defId) ? 1 : 0.4) : 0.7;
  const score =
    100 *
    (0.25 * norm(infra, 70, 130) +
      0.2 * norm(r.safety, 30, 80) +
      0.15 * 0.5 +
      0.15 * tagFit +
      0.1 * norm(hc, 80, 160) +
      0.1 * norm(r.env, 40, 90) +
      0.05 * norm(100 - r.chaos, 30, 90));
  return score;
}

// ─────────────────────────────────────────────────────────────
// 선거
// ─────────────────────────────────────────────────────────────

function tickElections(game: GameState, abs: number, rng: Rng): boolean {
  let paused = false;
  const next = game.elections.find((e) => e.dateDay >= abs && !game.electionHistory.some((h) => h.dateDay === e.dateDay));
  if (!next) return false;
  const daysLeft = next.dateDay - abs;

  if (!game.currentElection || game.currentElection.dateDay !== next.dateDay) {
    if (daysLeft <= 180) {
      const e =
        next.kind === 'local'
          ? createLocalElection(game, next.dateDay)
          : createPresidentialElection(game, next.dateDay);
      game.currentElection = e;
      addNews(game, 'politics', `${electionLabel(next.kind, dateFromAbsolute(next.dateDay).year)} D-180. 판세 분석을 시작하세요.`);
    }
  }

  const e = game.currentElection;
  if (!e) return false;
  if (daysLeft === 90 && e.kind === 'presidential' && e.phase === 'upcoming') {
    e.phase = 'campaign';
    addNews(game, 'politics', '대선 후보 등록·공천 국면. 출마 조건을 확인하세요.');
  }
  if (daysLeft <= 30 && e.phase === 'campaign') {
    e.phase = 'campaign';
  }
  if (daysLeft === 7) {
    addNews(game, 'politics', `${electionLabel(e.kind, game.date.year)} D-7. 최종 여론조사 발표.`);
  }
  if (daysLeft <= 0 && e.phase !== 'done') {
    finishElection(game, e, rng);
    paused = true;
  }
  return paused;
}

/** 당 자금 → 캠페인 자금 전환 금액 선택지 */
export const CAMPAIGN_FUND_STEPS = [30, 100];

/**
 * 당 자금을 캠페인 자금으로 직접 전환한다.
 * 출마 선언 전(대선 등록 기간)에도 쓸 수 있어, 모은 돈을 유세·광고에 먼저 쌓아둘 수 있다.
 */
export function fundCampaign(game: GameState, amount: number): { ok: boolean; reason?: string; message?: string } {
  const e = game.currentElection;
  if (!e) return { ok: false, reason: '진행 중인 선거가 없습니다' };
  if (e.phase === 'done') return { ok: false, reason: '이미 개표가 끝난 선거입니다' };
  const party = game.parties.find((p) => p.id === game.player.partyId)!;
  const amt = Math.round(amount);
  if (!Number.isFinite(amt) || amt <= 0) return { ok: false, reason: '지원 금액이 올바르지 않습니다' };
  if (party.funds < amt) return { ok: false, reason: `당 자금 부족 (${Math.round(party.funds)}억 보유)` };
  party.funds = Math.round((party.funds - amt) * 10) / 10;
  e.campaignFunds = Math.round(e.campaignFunds + amt);
  const label = e.kind === 'presidential' ? '대선' : '지방선거';
  addNews(game, 'politics', `[선거] ${party.name}, ${label} 캠페인 자금 ${amt}억 지원.`);
  return { ok: true, message: `당 자금 ${amt}억 → 캠페인 자금` };
}

export function declareCandidacy(game: GameState): { ok: boolean; reason?: string } {
  const e = game.currentElection;
  if (!e) return { ok: false, reason: '진행 중인 선거가 없습니다' };
  if (e.phase === 'done') return { ok: false, reason: '이미 개표가 끝난 선거입니다' };
  if (e.playerRunning) return { ok: false, reason: '이미 출마 등록했습니다' };
  const check = eligibility(game);
  if (!check.ok) {
    const miss = check.items.filter((i) => !i.ok).map((i) => i.label).join(' · ');
    return { ok: false, reason: `출마 조건 미충족 — ${miss}` };
  }
  e.playerRunning = true;
  e.phase = 'campaign';
  const party = game.parties.find((p) => p.id === game.player.partyId)!;
  // 공천 지원금 (당이 보태는 기본 선거자금) — 이미 모아둔 캠페인 자금에 더한다
  e.campaignFunds = Math.round(e.campaignFunds + party.funds / (e.kind === 'presidential' ? 6 : 10));  const exists = e.candidates.some((c) => c.isPlayer);
  if (!exists) {
    e.candidates.push({
      id: 'player',
      name: game.player.name,
      partyId: party.id,
      isPlayer: true,
      awareness: game.player.awareness,
      drive: game.player.drive,
      integrity: game.player.integrity,
      localBase: game.player.localBase,
      voteShare: 0,
      raw: 0,
    });
  }
  addNews(game, 'politics', `${game.player.name}, ${e.kind === 'presidential' ? '대선' : '지방선거'} 출마 선언.`);
  return { ok: true };
}

export function campaignAction(game: GameState, action: string): { ok: boolean; reason?: string; message?: string } {
  const e = game.currentElection;
  if (!e || e.phase === 'done') return { ok: false, reason: '캠페인 기간이 아닙니다' };
  if (!e.playerRunning) return { ok: false, reason: '출마하지 않았습니다' };
  const actions: Record<string, { cost: number; bonus: number; cooldown: number; label: string }> = {
    rally: { cost: 8, bonus: 1.1, cooldown: 3, label: '유세' },
    debate: { cost: 15, bonus: 2.0, cooldown: 30, label: 'TV토론' },
    pledge: { cost: 5, bonus: 0.8, cooldown: 3, label: '공약 발표' },
    tour: { cost: 12, bonus: 0.9, cooldown: 5, label: '지역 순회' },
    negative: { cost: 10, bonus: 0.7, cooldown: 10, label: '네거티브' },
    sns: { cost: 3, bonus: 0.5, cooldown: 2, label: 'SNS 캠페인' },
  };
  const a = actions[action];
  if (!a) return { ok: false, reason: '알 수 없는 액션' };
  const used = e.actionsUsed[action] ?? 0;
  if (used >= (action === 'debate' ? 1 : 12)) return { ok: false, reason: '횟수 초과' };
  if (e.campaignFunds < a.cost) return { ok: false, reason: '캠페인 자금 부족' };
  e.campaignFunds -= a.cost;
  e.actionsUsed[action] = used + 1;
  const decay = Math.max(0.4, 1 - used * 0.08);
  const rng = new Rng(hashSeed(game.seed, game.absoluteDay, 21, action.length));
  const success = rng.chance(action === 'negative' ? 0.8 : 0.85);
  const gain = success ? a.bonus * decay : -a.bonus * 0.5 * decay;
  e.campaignBonus.player = (e.campaignBonus.player ?? 0) + gain;
  if (action === 'negative') {
    const other = e.candidates.find((c) => !c.isPlayer && c.partyId !== game.player.partyId);
    if (other) e.campaignBonus[other.id] = (e.campaignBonus[other.id] ?? 0) - 1.2;
  }
  return { ok: true, message: `${a.label} ${success ? '성공' : '역풍'} (${gain > 0 ? '+' : ''}${gain.toFixed(1)}%p)` };
}

export function finishElection(game: GameState, e: ElectionState, rng: Rng) {
  const outcome = resolveElection(game, e, rng);
  const result = outcome.result;
  e.phase = 'done';
  e.result = result;
  game.electionHistory.push(result);

  const pr = game.regions.find((r) => r.id === game.player.regionId)!;

  if (result.fraudulent) {
    game.stats.fraudTriggered += 1;
    const trust = outcome.trustPenalty ?? -20;
    game.player.trust = trust;
    const fraudParty = game.parties.find((p) => p.id === outcome.fraudulentPartyId)!;
    fraudParty.support = Math.max(0.5, fraudParty.support * 0.12);
    for (const r of game.regions) {
      if (r.support[fraudParty.id] !== undefined) r.support[fraudParty.id] = Math.max(0.3, r.support[fraudParty.id] * 0.3);
    }
    fraudParty.corruption = clamp(fraudParty.corruption + 5, 0, 100);
    pr.chaos = clamp(pr.chaos + 30, 0, 100);
    pr.happiness = clamp(pr.happiness - 25, 0, 100);
    pr.economy = clamp(pr.economy - 8, 45, 165);
    game.player.fraudWins = result.playerWon ? game.player.fraudWins + 1 : game.player.fraudWins;
    addNews(game, 'bad', `[속보] 부정선거 논란 — ${fraudParty.name} 후보가 승리 선언. 시민 신뢰 ${trust}.`);
    addNews(game, 'bad', '개표소 전산 오류·투표지 인쇄소 의혹. 시민들이 거리로 나왔다.');
  }

  if (e.kind === 'local') {
    // 다른 권역 시장도 갱신
    for (const r of game.regions) {
      if (r.isPlayer) continue;
      const sorted = Object.entries(r.support).sort((a, b) => b[1] - a[1]);
      r.mayor.partyId = sorted[0][0];
      r.mayor.termStart = game.absoluteDay;
      r.mayor.termEnd = game.absoluteDay + 4 * 360;
      r.mayor.approval = clamp(50 + (r.happiness - 55) * 0.3, 20, 85);
    }
    if (result.playerWon) {
      game.player.isIncumbent = true;
      game.player.termStartDay = game.absoluteDay;
      game.player.approval = clamp(game.player.approval + 5, 3, 95);
      pr.mayor.partyId = game.player.partyId;
      pr.mayor.name = game.player.name;
      pr.mayor.termStart = game.absoluteDay;
      pr.mayor.termEnd = game.absoluteDay + 4 * 360;
      pr.isPlayer = true;
      addNews(game, 'good', `[당선] ${game.player.name} 후보, ${REGION_BY_ID[pr.defId].short} ${e.kind === 'local' ? '시장' : ''} 재선에 성공했습니다.`);
      const party = game.parties.find((p) => p.id === game.player.partyId)!;
      party.corruption = clamp(party.corruption + 2, 0, 100);
      party.factionSupport = clamp(party.factionSupport + 15, 0, 100);
      game.player.politicalCapital = clamp(game.player.politicalCapital + 20, 0, 100);
    } else {
      // 야인 루프
      game.player.isIncumbent = false;
      pr.isPlayer = false;
      const winner = game.parties.find((p) => p.id === result.winnerPartyId)!;
      pr.mayor.partyId = winner.id;
      pr.mayor.name = result.winnerName;
      pr.mayor.termStart = game.absoluteDay;
      pr.mayor.termEnd = game.absoluteDay + 4 * 360;
      const party = game.parties.find((p) => p.id === game.player.partyId)!;
      party.factionSupport = clamp(party.factionSupport - 20, 0, 100);
      addNews(game, 'bad', `[낙선] ${game.player.name} 후보, ${result.rows[0].share.toFixed(1)}%로 패배. 야인으로 돌아갑니다.`);
    }
  } else {
    if (result.playerWon) {
      game.player.isPresident = true;
      game.player.presidentialTerms += 1;
      game.player.approval = clamp(result.rows[0].share + 5, 3, 95);
      game.player.termStartDay = game.absoluteDay;
      addNews(game, 'good', `[당선] ${game.player.name}, 제21대 대통령 당선. 득표율 ${result.rows[0].share.toFixed(1)}%.`);
    } else {
      addNews(game, 'bad', `[대선 패배] ${game.player.name} 후보 ${result.rows.find((r) => r.partyId === game.player.partyId)?.share.toFixed(1) ?? 0}%. 다음 기회를 노립니다.`);
      const party = game.parties.find((p) => p.id === game.player.partyId)!;
      party.factionSupport = clamp(party.factionSupport - 10, 0, 100);
    }
  }

  game.currentElection = e;
  game.paused = game.autoPauseRules.election ? true : game.paused;

  // 선거 결과가 여론을 흔든다 (다음 달 정산에서 정규화)
  const bump = (regionId: string, partyId: string, delta: number) => {
    const rg = game.regions.find((x) => x.id === regionId);
    if (!rg || rg.support[partyId] === undefined) return;
    rg.support[partyId] = Math.max(0.3, rg.support[partyId] + delta);
  };
  if (e.kind === 'local' && e.regionId) {
    bump(e.regionId, result.winnerPartyId, 3.5);
    for (const row of result.rows.slice(1)) bump(e.regionId, row.partyId, -1.2);
  } else {
    for (const r of game.regions) {
      bump(r.id, result.winnerPartyId, 2.2);
      for (const row of result.rows.slice(1)) bump(r.id, row.partyId, -0.8);
    }
  }
  // 합계 100으로 정규화 (그래프가 바로 맞도록)
  for (const r of game.regions) {
    const total = Object.values(r.support).reduce((s, v) => s + v, 0);
    if (total > 0) for (const k of Object.keys(r.support)) r.support[k] = (r.support[k] / total) * 100;
  }
}

// ─────────────────────────────────────────────────────────────
// 야인 액션 / 대통령 권한
// ─────────────────────────────────────────────────────────────

export function outlawAction(game: GameState, action: string): { ok: boolean; message: string } {
  const r = game.regions.find((x) => x.id === game.player.regionId)!;
  const party = game.parties.find((p) => p.id === game.player.partyId)!;
  if (game.player.isIncumbent) return { ok: false, message: '현직일 때는 야인 액션을 쓸 수 없습니다' };
  const actions: Record<string, { pc: number; cash: number; support: number; awareness: number; label: string }> = {
    visit: { pc: 0, cash: 0, support: 0.5, awareness: 1, label: '지역구 방문' },
    criticize: { pc: 0, cash: 0, support: 0.3, awareness: 0, label: '정책 비판' },
    interview: { pc: 0, cash: 3, support: 0.2, awareness: 2, label: '언론 인터뷰' },
    reform: { pc: 0, cash: 30, support: 0.4, awareness: 0, label: '당 쇄신' },
    volunteer: { pc: 0, cash: 0, support: 0.4, awareness: 0.5, label: '현장 활동' },
    prepare: { pc: 0, cash: 12, support: 0.3, awareness: 3, label: '대선 준비(전국 순방)' },
  };
  const a = actions[action];
  if (!a) return { ok: false, message: '알 수 없는 액션' };
  if (a.cash && party.funds < a.cash) return { ok: false, message: '당 자금 부족' };
  if (a.cash) party.funds -= a.cash;
  r.support[game.player.partyId] = (r.support[game.player.partyId] ?? 3) + a.support;
  game.player.awareness = clamp(game.player.awareness + a.awareness, 0, 100);
  if (action === 'reform') {
    party.factionSupport = clamp(party.factionSupport + 8, 0, 100);
    party.corruption = clamp(party.corruption - 2, 0, 100);
  }
  addNews(game, 'politics', `[야인] ${game.player.name}, ${a.label}. 지지율 상승.`);
  return { ok: true, message: `${a.label} 완료 (+${a.support}%p)` };
}

/**
 * 당 쇄신 — 현직·야인 모두 쓸 수 있는 당무 액션.
 * 당 자금을 써서 당내 지지도를 올리고 부패도를 낮춘다 (스캔들·낙선으로 떨어진 당내 지지도 회복 수단).
 */
export function reformParty(game: GameState): { ok: boolean; message: string } {
  const party = game.parties.find((p) => p.id === game.player.partyId)!;
  const cd = game.policyCooldowns['reform'] ?? 0;
  if (cd > game.absoluteDay) return { ok: false, message: `다음 쇄신까지 ${cd - game.absoluteDay}일` };
  if (party.funds < 30) return { ok: false, message: `당 자금 부족 (30억 필요 · 보유 ${Math.round(party.funds)}억)` };
  party.funds = Math.round((party.funds - 30) * 10) / 10;
  party.factionSupport = clamp(party.factionSupport + 8, 0, 100);
  party.corruption = clamp(party.corruption - 2, 0, 100);
  game.policyCooldowns['reform'] = game.absoluteDay + 120;
  addNews(game, 'politics', `[당무] ${party.name}, 당 쇄신 단행 — 당내 지지도 ${Math.round(party.factionSupport)}%.`);
  return { ok: true, message: `당 쇄신 완료 (당내 +8 → ${Math.round(party.factionSupport)}%, 부패 -2)` };
}

export function presidentAction(game: GameState, policyId: string, regionId?: string): { ok: boolean; message: string } {
  const def = POLICY_BY_ID[policyId];
  if (!def) return { ok: false, message: '알 수 없는 카드' };
  if (!game.player.isPresident) return { ok: false, message: '대통령만 사용할 수 있습니다' };
  const cd = nationalCooldownLeft(game, policyId);
  if (cd > 0) return { ok: false, message: `${def.name} 쿨다운 ${cd}일 남음` };
  if (game.player.politicalCapital < def.pc) return { ok: false, message: `정치자본 부족 (${def.pc} 필요)` };

  if ((policyId === 'X01' || policyId === 'X02') && regionId) {
    const r = game.regions.find((x) => x.id === regionId)!;
    if (def.cost && r.cash < def.cost) return { ok: false, message: `예산 부족 (${def.cost}억)` };
    game.player.politicalCapital -= def.pc;
    if (def.cost) r.cash -= def.cost;
    if (policyId === 'X02') {
      r.cash += 400;
      r.modifiers.push({ id: 'X02', label: '국책 인프라 지정', daysLeft: 720, effect: { economy: 0.6 }, source: 'policy' });
      addNews(game, 'politics', `[대통령] ${REGION_BY_ID[r.defId].short} 국책 인프라 지정.`);
    } else {
      r.modifiers.push({ id: 'X01', label: '교부금 재배분', daysLeft: 360, effect: {}, source: 'policy', monthlyCost: -20 });
      addNews(game, 'politics', `[대통령] ${REGION_BY_ID[r.defId].short} 교부금 +20% 재배분.`);
    }
    applyPresidentCorruption(game, def.presidentCorruption?.[0] ?? 0, def.presidentCorruption?.[1] ?? 0);
    game.policyCooldowns[policyId] = game.absoluteDay + def.cooldown;
    return { ok: true, message: policyId === 'X02' ? '국책 인프라 지정 완료' : '교부금 재배분 완료' };
  }
  const res = fireNationalPolicy(game, policyId);
  return { ok: res.ok, message: res.ok ? `${def.name} 시행` : res.reason ?? '실패' };
}

// ─────────────────────────────────────────────────────────────
// 업적 / 엔딩
// ─────────────────────────────────────────────────────────────

export const ACHIEVEMENTS: Record<string, string> = {
  first: '첫 삽 — 첫 건물 완공',
  builder: '도시 설계자 — 건물 20개 완공',
  pop10m: '인구 1천만',
  hunter: '기업 사냥꾼 — 기업 5개 유치',
  tour: '관광 1번지 — 관광 120',
  green: '그린 시티 — 환경 90',
  econ: '경제 대국 — 경제 130',
  president: '대한민국 대통령',
  fraudking: '부패의 왕 — 부정선거로 당선',
  reelected: '재선',
  clean: '청렴한 손 — 부패 10 미만 4년',
  collapsed: '몰락 — 시민 신뢰 붕괴',
  island: '섬에서 대통령',
};

function checkAchievements(game: GameState) {
  const add = (id: string, label: string) => {
    if (!game.achievements.includes(id)) {
      game.achievements.push(id);
      addNews(game, 'good', `[업적] ${label}`);
    }
  };
  const pr = game.regions.find((r) => r.id === game.player.regionId)!;
  if (game.stats.buildingsBuilt >= 1) add('first', ACHIEVEMENTS.first);
  if (game.stats.buildingsBuilt >= 20) add('builder', ACHIEVEMENTS.builder);
  if (game.player.isPresident) add('president', ACHIEVEMENTS.president);
  if (game.player.isPresident && REGION_BY_ID[game.player.regionId]?.tags.includes('도서')) add('island', ACHIEVEMENTS.island);
  if (game.stats.fraudTriggered > 0) add('fraudking', ACHIEVEMENTS.fraudking);
  if (game.player.isIncumbent && game.electionHistory.some((e) => e.kind === 'local' && e.playerWon)) add('reelected', ACHIEVEMENTS.reelected);

  // 초기값만으로 즉시 달성되는 업적을 막기 위해 반년 뒤부터 판정
  if (game.absoluteDay < 180) return;
  if (pr.pop >= 1000) add('pop10m', ACHIEVEMENTS.pop10m);
  if (game.stats.companiesAttracted >= 5) add('hunter', ACHIEVEMENTS.hunter);
  if (pr.tourism >= 120) add('tour', ACHIEVEMENTS.tour);
  if (pr.env >= 90) add('green', ACHIEVEMENTS.green);
  if (pr.economy >= 130) add('econ', ACHIEVEMENTS.econ);
  const party = game.parties.find((p) => p.id === game.player.partyId)!;
  if (party.corruption < 10 && game.absoluteDay > 4 * 360) add('clean', ACHIEVEMENTS.clean);
  if (game.player.trust <= -30) add('collapsed', ACHIEVEMENTS.collapsed);
  void gradeOf;
}
