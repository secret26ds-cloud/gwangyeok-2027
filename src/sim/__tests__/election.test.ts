import { describe, expect, it } from 'vitest';
import { makeGame, runDays } from './helpers';
import {
  createLocalElection,
  createPresidentialElection,
  eligibility,
  gradeOf,
  presidentialRunStatus,
  resolveElection,
} from '../elections';
import { declareCandidacy, finishElection } from '../engine';
import { absoluteFromDate } from '../calendar';
import { Rng } from '../rng';

describe('선거 시스템', () => {
  it('지방선거에서 지지율이 높은 정당 후보가 이긴다', () => {
    const game = makeGame({ regionId: 'busan' });
    const region = game.regions.find((r) => r.id === 'busan')!;
    for (const k of Object.keys(region.support)) region.support[k] = 1;
    region.support.yusu = 70;
    const e = createLocalElection(game, 1084);
    const outcome = resolveElection(game, e, new Rng(5));
    expect(outcome.result.winnerPartyId).toBe('yusu');
    expect(outcome.result.playerWon).toBe(false);
    expect(outcome.result.rows[0].share).toBeGreaterThan(40);
    const sum = outcome.result.rows.reduce((s, r) => s + r.share, 0);
    expect(Math.abs(sum - 100)).toBeLessThan(1);
  });

  it('낙선하면 야인 루프로 전환된다 (권한은 AI에게)', () => {
    const game = makeGame({ regionId: 'busan' });
    const region = game.regions.find((r) => r.id === 'busan')!;
    for (const k of Object.keys(region.support)) region.support[k] = 1;
    region.support.yusu = 80;
    const e = createLocalElection(game, 1084);
    finishElection(game, e, new Rng(11));
    expect(game.player.isIncumbent).toBe(false);
    expect(region.isPlayer).toBe(false);
    expect(region.mayor.partyId).toBe('yusu');
    expect(game.player.approval).toBeGreaterThan(0);
  });

  it('당선하면 현직이 유지되고 정치자본이 오른다', () => {
    const game = makeGame({ regionId: 'busan' });
    const region = game.regions.find((r) => r.id === 'busan')!;
    for (const k of Object.keys(region.support)) region.support[k] = 1;
    region.support.minsa = 85;
    const beforePC = game.player.politicalCapital;
    const e = createLocalElection(game, 1084);
    finishElection(game, e, new Rng(12));
    expect(game.player.isIncumbent).toBe(true);
    expect(region.isPlayer).toBe(true);
    expect(game.player.politicalCapital).toBeGreaterThan(beforePC);
  });

  it('대선 출마 조건 7개를 정확히 검사한다', () => {
    const game = makeGame({ age: 34 });
    expect(eligibility(game).ok).toBe(false);
    const young = eligibility(game).items.find((i) => i.label === '나이')!;
    expect(young.ok).toBe(false);

    game.player.age = 45;
    game.player.performanceScore = 70;
    game.player.awareness = 60;
    const party = game.parties.find((p) => p.id === game.player.partyId)!;
    party.funds = 900;
    party.factionSupport = 60;
    party.corruption = 40;
    const e = eligibility(game);
    expect(e.ok).toBe(true);
    expect(e.items.filter((i) => i.ok)).toHaveLength(7);

    party.corruption = 75;
    expect(eligibility(game).ok).toBe(false);
  });

  it('대선은 14개 권역 인구 가중으로 득표를 계산한다', () => {
    const game = makeGame();
    const e = createPresidentialElection(game, 1712);
    expect(e.candidates.length).toBeGreaterThan(2);
    const outcome = resolveElection(game, e, new Rng(3));
    const sum = outcome.result.rows.reduce((s, r) => s + r.share, 0);
    expect(Math.abs(sum - 100)).toBeLessThan(1);
    expect(outcome.result.turnout).toBeGreaterThanOrEqual(65);
  });

  it('성과 등급 경계값', () => {
    expect(gradeOf(90)).toBe('S');
    expect(gradeOf(70)).toBe('A');
    expect(gradeOf(55)).toBe('B');
    expect(gradeOf(40)).toBe('C');
    expect(gradeOf(25)).toBe('D');
    expect(gradeOf(10)).toBe('F');
  });

  it('선거일이 오면 자동으로 개표까지 진행된다', () => {
    const game = makeGame({ regionId: 'sejong', seed: 2027 });
    runDays(game, 1090);
    expect(game.electionHistory.length).toBeGreaterThanOrEqual(1);
    expect(game.electionHistory[0].kind).toBe('local');
    expect(game.currentElection?.phase).toBe('done');
  });

  it('나이는 1년마다 한 살씩 오른다', () => {
    const game = makeGame({ age: 34 });
    const start = game.player.age;
    runDays(game, 360);
    expect(game.player.age).toBe(start + 1);
    runDays(game, 360);
    expect(game.player.age).toBe(start + 2);
  });

  it('조건이 모두 찼는지를 항목별로 정확히 판단한다', () => {
    const game = makeGame({ age: 39 });
    const status = eligibility(game);
    expect(status.items).toHaveLength(7);
    expect(status.items.find((i) => i.label === '나이')!.ok).toBe(false);
    game.player.age = 40;
    expect(eligibility(game).items.find((i) => i.label === '나이')!.ok).toBe(true);

    // 표시값과 판정 기준이 일치한다 (예전에는 /5 로 나눈 값이 적혀 있었다)
    const party = game.parties.find((p) => p.id === game.player.partyId)!;
    party.funds = 260;
    const fundItem = eligibility(game).items.find((i) => i.label === '캠페인 자금')!;
    expect(fundItem.value).toBe('260억');
    expect(fundItem.ok).toBe(true);
  });

  it('대선 출마 조건을 채우면 대선 기간에 즉시 출마 가능으로 인식된다', () => {
    const game = makeGame({ regionId: 'seoul', seed: 2027 });
    const party = game.parties.find((p) => p.id === game.player.partyId)!;
    const satisfy = () => {
      game.player.age = 45;
      game.player.performanceScore = 62;
      game.player.awareness = 61;
      party.funds = 500;
      party.factionSupport = 62;
      party.corruption = 35;
    };

    // 대선이 열리기 전에도 '조건 충족'으로 보인다
    satisfy();
    const before = presidentialRunStatus(game);
    expect(before.eligible).toBe(true);
    expect(before.canDeclare).toBe(false);
    expect(before.reason).toContain('D-');

    // 2032 대선 D-180 시점으로 이동
    const openDay = absoluteFromDate(2032, 3, 3) - 180;
    runDays(game, openDay - game.absoluteDay + 1);
    satisfy();
    expect(game.currentElection?.kind).toBe('presidential');
    const status = presidentialRunStatus(game);
    expect(status.eligible).toBe(true);
    expect(status.canDeclare).toBe(true);
    expect(status.reason).toBe('출마 가능');

    const res = declareCandidacy(game);
    expect(res.ok).toBe(true);
    expect(game.currentElection!.playerRunning).toBe(true);
    expect(game.currentElection!.candidates.some((c) => c.isPlayer)).toBe(true);
    expect(presidentialRunStatus(game).reason).toBe('출마 등록 완료');
  });

  it('조건이 모자라면 출마 선언이 거부되고 사유를 알려준다', () => {
    const game = makeGame({ regionId: 'seoul', seed: 2027, age: 33 });
    const openDay = absoluteFromDate(2032, 3, 3) - 120;
    runDays(game, openDay);
    game.player.age = 33;
    game.player.awareness = 20;
    const status = presidentialRunStatus(game);
    expect(status.eligible).toBe(false);
    expect(status.canDeclare).toBe(false);
    const res = declareCandidacy(game);
    expect(res.ok).toBe(false);
    expect(res.reason).toContain('나이');
  });

  it('현직 대통령은 자동으로 후보에 오른다', () => {
    const game = makeGame();
    game.player.isPresident = true;
    const e = createPresidentialElection(game, absoluteFromDate(2032, 3, 3));
    expect(e.playerRunning).toBe(true);
    expect(e.candidates.some((c) => c.isPlayer)).toBe(true);
    expect(e.phase).toBe('campaign');
  });
});
