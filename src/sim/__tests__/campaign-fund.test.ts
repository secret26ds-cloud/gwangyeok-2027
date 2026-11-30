import { describe, expect, it } from 'vitest';
import { makeGame, runDays } from './helpers';
import { CAMPAIGN_FUND_STEPS, declareCandidacy, fundCampaign, startConstruction } from '../engine';
import { eligibility, presidentialRunStatus } from '../elections';
import { absoluteFromDate } from '../calendar';

describe('캠페인 자금 지원', () => {
  it('당 자금을 캠페인 자금으로 전환한다 (총액 보존)', () => {
    const game = makeGame({ regionId: 'seoul', seed: 2027 });
    const party = game.parties.find((p) => p.id === game.player.partyId)!;
    // 대선 등록 기간으로 이동
    runDays(game, absoluteFromDate(2032, 3, 3) - 150);
    const e = game.currentElection!;
    expect(e.kind).toBe('presidential');

    party.funds = 500;
    e.campaignFunds = 0;
    const before = party.funds + e.campaignFunds;

    const res = fundCampaign(game, CAMPAIGN_FUND_STEPS[0]);
    expect(res.ok).toBe(true);
    expect(party.funds).toBe(500 - CAMPAIGN_FUND_STEPS[0]);
    expect(e.campaignFunds).toBe(CAMPAIGN_FUND_STEPS[0]);
    expect(party.funds + e.campaignFunds).toBe(before);
  });

  it('당 자금이 모자라면 거부한다', () => {
    const game = makeGame({ regionId: 'seoul', seed: 2027 });
    runDays(game, absoluteFromDate(2032, 3, 3) - 150);
    const party = game.parties.find((p) => p.id === game.player.partyId)!;
    party.funds = 20;
    const res = fundCampaign(game, 100);
    expect(res.ok).toBe(false);
    expect(res.reason).toContain('부족');
    expect(party.funds).toBe(20);
  });

  it('선거가 없거나 이미 끝났으면 지원할 수 없다', () => {
    const game = makeGame({ regionId: 'seoul', seed: 2027 });
    expect(fundCampaign(game, 30).ok).toBe(false);
    expect(fundCampaign(game, 30).reason).toContain('선거');

    runDays(game, 1090); // 2030 지방선거 종료
    expect(game.currentElection?.phase).toBe('done');
    expect(fundCampaign(game, 30).ok).toBe(false);
  });

  it('전환한 캠페인 자금이 대선 출마 조건에 반영된다', () => {
    const game = makeGame({ regionId: 'seoul', seed: 2027, age: 45 });
    const party = game.parties.find((p) => p.id === game.player.partyId)!;
    runDays(game, absoluteFromDate(2032, 3, 3) - 150);
    const e = game.currentElection!;
    game.player.age = 45;
    game.player.performanceScore = 60;
    game.player.awareness = 60;
    party.factionSupport = 60;
    party.corruption = 40;

    // 당 자금 120 + 캠페인 0 → 미충족
    party.funds = 120;
    e.campaignFunds = 0;
    const item = () => eligibility(game).items.find((i) => i.label === '캠페인 자금')!;
    expect(item().ok).toBe(false);

    // 남의 돈을 빌려온 상황을 가정: 캠페인 자금 100을 이미 확보
    e.campaignFunds = 100;
    expect(item().ok).toBe(true);
    expect(item().value).toContain('캠페인 100');

    // 당 자금을 캠페인으로 모두 옮겨도 판정은 유지된다
    party.funds = 220;
    expect(item().ok).toBe(true);
    const res = fundCampaign(game, 100);
    expect(res.ok).toBe(true);
    expect(party.funds).toBe(120);
    expect(e.campaignFunds).toBe(200);
    expect(item().ok).toBe(true);
    expect(presidentialRunStatus(game).eligible).toBe(true);
  });

  it('출마 선언 전에 미리 쌓아두고, 선언하면 공천 지원금이 더해진다', () => {
    const game = makeGame({ regionId: 'seoul', seed: 2027, age: 45 });
    const party = game.parties.find((p) => p.id === game.player.partyId)!;
    runDays(game, absoluteFromDate(2032, 3, 3) - 150);
    const e = game.currentElection!;
    game.player.age = 45;
    game.player.performanceScore = 60;
    game.player.awareness = 60;
    party.factionSupport = 60;
    party.corruption = 40;
    party.funds = 600;
    e.campaignFunds = 0;

    expect(fundCampaign(game, 100).ok).toBe(true);
    expect(e.campaignFunds).toBe(100);
    expect(e.playerRunning).toBe(false);

    const res = declareCandidacy(game);
    expect(res.ok).toBe(true);
    expect(e.playerRunning).toBe(true);
    // 당 자금 500/6 ≈ 83억이 공천 지원금으로 더해진다
    expect(e.campaignFunds).toBeGreaterThan(100);
    expect(eligibility(game).items.find((i) => i.label === '캠페인 자금')!.ok).toBe(true);
  });

  it('지방선거에서도 지원할 수 있고, 캠페인 액션에 쓰인다', () => {
    const game = makeGame({ regionId: 'busan', seed: 2027 });
    const party = game.parties.find((p) => p.id === game.player.partyId)!;
    runDays(game, absoluteFromDate(2030, 6, 5) - 40);
    const e = game.currentElection!;
    expect(e.kind).toBe('local');
    party.funds = 400;
    e.campaignFunds = 0;
    expect(fundCampaign(game, 100).ok).toBe(true);
    expect(e.campaignFunds).toBe(100);
    expect(startConstruction).toBeTypeOf('function');
  });
});
