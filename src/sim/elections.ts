import type {
  Candidate,
  ElectionKind,
  ElectionResult,
  ElectionState,
  GameState,
  RegionState,
} from './types';
import { clamp, Rng } from './rng';
import { fraudChance } from './corruption';
import { BALANCE } from '../data/balance';

const SURNAMES = ['김', '이', '박', '최', '정', '강', '조', '윤', '장', '임', '한', '오', '서', '신', '권', '황', '안', '송', '전', '홍'];
const GIVEN = ['민준', '서연', '도현', '지우', '현우', '수빈', '태호', '예린', '재현', '가온', '승우', '하윤', '정우', '나연', '성민'];

export function randomName(rng: Rng): string {
  return `${rng.pick(SURNAMES)}${rng.pick(GIVEN)}`;
}

export function playerRegion(game: GameState): RegionState {
  return game.regions.find((r) => r.id === game.player.regionId)!;
}

export function candidateCoeff(c: Candidate): number {
  const avg = (c.awareness + c.drive + c.integrity + c.localBase) / 4;
  return 0.85 + 0.2 * (avg / 100) + 0.08 * ((c.awareness - 50) / 100);
}

function tagFit(game: GameState, region: RegionState, partyId: string): number {
  const party = game.parties.find((p) => p.id === partyId);
  if (!party) return 1;
  const tags = region.defId;
  let fit = 1;
  // 권역 성향과 정당 색의 궁합 (간단 규칙)
  const progressiveRegions = ['jeonbuk', 'jeonnam', 'gwangju'];
  const conservativeRegions = ['gyeongbuk', 'gyeongnam', 'busan', 'gangwon', 'chungnam', 'ulleung'];
  if (party.block === 'progressive' && progressiveRegions.includes(tags)) fit += 0.05;
  if (party.block === 'conservative' && conservativeRegions.includes(tags)) fit += 0.05;
  if (party.block === 'balanced' && ['sejong', 'jeju'].includes(tags)) fit += 0.03;
  return fit;
}

export function createLocalElection(game: GameState, dateDay: number): ElectionState {
  const region = playerRegion(game);
  const rng = new Rng(game.seed + dateDay + 11);
  const candidates: Candidate[] = [];

  const playerParty = game.parties.find((p) => p.id === game.player.partyId)!;
  candidates.push({
    id: 'player',
    name: game.player.name,
    partyId: playerParty.id,
    isPlayer: true,
    awareness: game.player.awareness,
    drive: game.player.drive,
    integrity: game.player.integrity,
    localBase: game.player.localBase,
    voteShare: 0,
    raw: 0,
  });

  for (const p of game.parties) {
    if (p.id === playerParty.id) continue;
    if (p.support < 4) continue;
    candidates.push({
      id: `ai-${p.id}`,
      name: randomName(rng),
      partyId: p.id,
      isPlayer: false,
      awareness: rng.int(45, 85),
      drive: rng.int(45, 85),
      integrity: rng.int(45, 85),
      localBase: rng.int(35, 75),
      voteShare: 0,
      raw: 0,
    });
  }

  return {
    kind: 'local',
    dateDay,
    regionId: region.id,
    phase: 'campaign',
    candidates,
    playerRunning: game.player.isIncumbent || game.player.awareness >= 20,
    campaignFunds: game.player.isIncumbent || game.player.awareness >= 20 ? Math.round(playerParty.funds / 10) : 0,
    actionsUsed: {},
    campaignBonus: {},
  };
}

export function createPresidentialElection(game: GameState, dateDay: number): ElectionState {
  const rng = new Rng(game.seed + dateDay + 7);
  const candidates: Candidate[] = [];
  const playerParty = game.parties.find((p) => p.id === game.player.partyId)!;

  // 현직 대통령만 자동으로 후보에 오른다. 도전자는 '대선 출마 선언'으로 등록한다.
  if (game.player.isPresident) {
    candidates.push({
      id: 'player',
      name: game.player.name,
      partyId: playerParty.id,
      isPlayer: true,
      awareness: game.player.awareness,
      drive: game.player.drive,
      integrity: game.player.integrity,
      localBase: game.player.localBase,
      voteShare: 0,
      raw: 0,
    });
  }

  for (const p of game.parties) {
    if (p.id === playerParty.id) continue;
    if (p.support < 4) continue;
    candidates.push({
      id: `ai-${p.id}`,
      name: randomName(rng),
      partyId: p.id,
      isPlayer: false,
      awareness: rng.int(55, 90),
      drive: rng.int(50, 85),
      integrity: rng.int(40, 85),
      localBase: rng.int(40, 80),
      voteShare: 0,
      raw: 0,
    });
  }

  return {
    kind: 'presidential',
    dateDay,
    phase: game.player.isPresident ? 'campaign' : 'upcoming',
    candidates,
    playerRunning: game.player.isPresident,
    campaignFunds: game.player.isPresident ? Math.round(playerParty.funds / 6) : 0,
    actionsUsed: {},
    campaignBonus: {},
  };
}

export interface EligibilityItem {
  label: string;
  value: string;
  ok: boolean;
  need: string;
}

export function eligibility(game: GameState): { ok: boolean; items: EligibilityItem[] } {
  const p = game.player;
  const party = game.parties.find((x) => x.id === p.partyId);
  const funds = party?.funds ?? 0;
  // 대선 캠페인에 바로 쓸 수 있는 돈 = 당 자금 + 이미 전환한 캠페인 자금
  const e = game.currentElection;
  const campaign = e && e.kind === 'presidential' && e.phase !== 'done' ? e.campaignFunds : 0;
  const warChest = funds + campaign;
  const items: EligibilityItem[] = [
    { label: '나이', value: `${p.age}세`, need: `만 ${BALANCE.election.presAge}세 이상`, ok: p.age >= BALANCE.election.presAge },
    { label: '기탁금', value: `${Math.round(funds)}억`, need: `${BALANCE.election.presDeposit}억 이상 보유`, ok: funds >= BALANCE.election.presDeposit },
    {
      label: '캠페인 자금',
      value: `${Math.round(warChest)}억${campaign > 0 ? ` (캠페인 ${Math.round(campaign)})` : ''}`,
      need: `확보 ${BALANCE.election.campaignMin}억 이상`,
      ok: warChest >= BALANCE.election.campaignMin,
    },
    { label: '당내 지지도', value: `${Math.round(party?.factionSupport ?? 0)}%`, need: '55% 이상', ok: (party?.factionSupport ?? 0) >= 55 },
    { label: '전국 인지도', value: `${Math.round(p.awareness)}`, need: '50 이상', ok: p.awareness >= 50 },
    { label: '임기 성과', value: `${Math.round(p.performanceScore)}점`, need: 'C등급(40점) 이상', ok: p.performanceScore >= 40 },
    { label: '당 부패도', value: `${Math.round(party?.corruption ?? 100)}`, need: '70 미만', ok: (party?.corruption ?? 100) < 70 },
  ];
  return { ok: items.every((i) => i.ok), items };
}

/** 대선 출마 가능 여부 — 조건 + 현재 대선 상태를 함께 본다 */
export function presidentialRunStatus(game: GameState): {
  eligible: boolean;
  canDeclare: boolean;
  reason: string;
  daysLeft: number | null;
} {
  const elig = eligibility(game);
  const e = game.currentElection;
  const isPres = e?.kind === 'presidential' && e.phase !== 'done';
  const nextPres = game.elections.find(
    (x) => x.kind === 'presidential' && !game.electionHistory.some((h) => h.dateDay === x.dateDay),
  );
  const daysLeft = nextPres ? nextPres.dateDay - game.absoluteDay : null;

  if (!elig.ok) {
    const miss = elig.items.filter((i) => !i.ok).map((i) => i.label);
    return { eligible: false, canDeclare: false, reason: `미충족: ${miss.join(', ')}`, daysLeft };
  }
  if (isPres && e) {
    if (e.playerRunning) return { eligible: true, canDeclare: false, reason: '출마 등록 완료', daysLeft: e.dateDay - game.absoluteDay };
    return { eligible: true, canDeclare: true, reason: '출마 가능', daysLeft: e.dateDay - game.absoluteDay };
  }
  return {
    eligible: true,
    canDeclare: false,
    reason: daysLeft !== null ? `다음 대선 D-${daysLeft} · 등록 개시 D-180` : '예정된 대선 없음',
    daysLeft,
  };
}

export function gradeOf(score: number): string {
  if (score >= 85) return 'S';
  if (score >= 70) return 'A';
  if (score >= 55) return 'B';
  if (score >= 40) return 'C';
  if (score >= 25) return 'D';
  return 'F';
}

function localRows(game: GameState, e: ElectionState, rng: Rng): { name: string; partyId: string; share: number; raw: number }[] {
  const region = game.regions.find((r) => r.id === e.regionId)!;
  const rows = e.candidates.map((c) => {
    const support = region.support[c.partyId] ?? 5;
    let raw = support * candidateCoeff(c) * tagFit(game, region, c.partyId);
    if (c.partyId === 'indep') raw *= 0.55;
    if (c.isPlayer && game.player.isIncumbent) raw *= 1.07;
    const bonus = e.campaignBonus[c.id] ?? 0;
    raw = Math.max(0.1, raw + bonus);
    return { name: c.name, partyId: c.partyId, share: 0, raw };
  });
  const total = rows.reduce((s, r) => s + r.raw, 0);
  for (const r of rows) r.share = (r.raw / total) * 100 + rng.range(-1.5, 1.5);
  const sum = rows.reduce((s, r) => s + Math.max(0, r.share), 0);
  for (const r of rows) r.share = (Math.max(0, r.share) / sum) * 100;
  return rows.sort((a, b) => b.share - a.share);
}

export function computePresidentialRows(
  game: GameState,
  e: ElectionState,
  rng: Rng,
): { name: string; partyId: string; share: number; raw: number }[] {
  const totals: Record<string, { name: string; partyId: string; raw: number; weight: number }> = {};
  for (const c of e.candidates) {
    totals[c.id] = { name: c.name, partyId: c.partyId, raw: 0, weight: 0 };
  }
  for (const region of game.regions) {
    const rows = e.candidates.map((c) => {
      const support = region.support[c.partyId] ?? 4;
      let raw = support * candidateCoeff(c) * tagFit(game, region, c.partyId);
      if (c.partyId === 'indep') raw *= 0.55;
      if (c.isPlayer) {
        if (game.player.regionId === region.id) raw *= 1.06;
        if (game.player.isPresident) raw *= 1.05;
      }
      raw = Math.max(0.05, raw + (e.campaignBonus[c.id] ?? 0) * 0.4);
      return { id: c.id, raw };
    });
    const total = rows.reduce((s, r) => s + r.raw, 0) || 1;
    for (const r of rows) {
      totals[r.id].raw += (r.raw / total) * region.pop;
      totals[r.id].weight += region.pop;
    }
  }
  const rows = Object.values(totals).map((t) => ({ name: t.name, partyId: t.partyId, share: 0, raw: t.raw }));
  const total = rows.reduce((s, r) => s + r.raw, 0) || 1;
  for (const r of rows) r.share = (r.raw / total) * 100 + rng.range(-1.0, 1.0);
  const sum = rows.reduce((s, r) => s + Math.max(0, r.share), 0);
  for (const r of rows) r.share = (Math.max(0, r.share) / sum) * 100;
  return rows.sort((a, b) => b.share - a.share);
}

export function turnoutOf(region: RegionState, presidential: boolean): number {
  if (presidential) return clamp(72 + 0.1 * region.chaos + 0.08 * 10, 65, 86);
  return clamp(54 + 0.12 * region.chaos + 0.1 * 10, 48, 68);
}

export interface ElectionOutcome {
  result: ElectionResult;
  fraudulentPartyId?: string;
  trustPenalty?: number;
}

export function resolveElection(game: GameState, e: ElectionState, rng: Rng): ElectionOutcome {
  const region = game.regions.find((r) => r.id === game.player.regionId)!;
  const isPres = e.kind === 'presidential';
  let rows = isPres ? computePresidentialRows(game, e, rng) : localRows(game, e, rng);

  const fraud = fraudChance(game);
  const fraudulent = fraud.chance > 0 && rng.chance(fraud.chance);

  let winnerPartyId = rows[0].partyId;
  let note = '';

  if (fraudulent && fraud.partyId) {
    // 최부패 당 강제 승리 (부정선거)
    winnerPartyId = fraud.partyId;
    const top = rows.find((r) => r.partyId === fraud.partyId);
    if (top) {
      rows = rows.map((r) => (r.partyId === fraud.partyId ? { ...r, share: Math.max(r.share, rows[0].share + 1.2) } : r));
      rows.sort((a, b) => b.share - a.share);
    }
    note = '개표소 전산 오류·투표지 인쇄소 야간 출입… 부정선거 의혹이 제기됐다.';
  }

  const winnerRow = rows.find((r) => r.partyId === winnerPartyId) ?? rows[0];
  const playerWon = winnerPartyId === game.player.partyId && e.candidates.some((c) => c.isPlayer);

  const result: ElectionResult = {
    kind: e.kind as ElectionKind,
    dateDay: e.dateDay,
    regionId: e.regionId,
    winnerPartyId,
    winnerName: winnerRow.name,
    playerWon,
    fraudulent,
    turnout: Math.round(turnoutOf(region, isPres)),
    rows: rows.map((r) => ({ name: r.name, partyId: r.partyId, share: Math.round(r.share * 10) / 10 })),
    note,
  };

  if (fraudulent && fraud.partyId) {
    const trustPenalty = -clamp((fraud.corruption - 80) * 1.5 + 10, 10, 50);
    return { result, fraudulentPartyId: fraud.partyId, trustPenalty };
  }
  return { result };
}
