import type { ElectionState, GameState } from '../sim/types';
import { candidateCoeff, eligibility, gradeOf, presidentialRunStatus } from '../sim/elections';
import { CAMPAIGN_FUND_STEPS } from '../sim/engine';
import { electionLabel } from '../sim/calendar';
import { dateFromAbsolute } from '../sim/calendar';
import { useGame } from '../store/gameStore';
import { Bar, Button, Chip, Panel, cx } from './ui';

export function ElectionRoom({ game }: { game: GameState }) {
  const campaign = useGame((s) => s.campaign);
  const run = useGame((s) => s.run);
  const fund = useGame((s) => s.fundCampaign);
  const e = game.currentElection;
  const next = game.elections.find((x) => x.dateDay > game.absoluteDay);
  const elig = eligibility(game);
  const runStatus = presidentialRunStatus(game);
  const party = game.parties.find((p) => p.id === game.player.partyId)!;
  const region = game.regions.find((r) => r.id === game.player.regionId)!;

  const lastResult = game.electionHistory[game.electionHistory.length - 1];

  return (
    <div className="space-y-3">
      {!e && (
        <Panel title="다가오는 선거">
          {next ? (
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-bold text-slate-100">
                  {electionLabel(next.kind, dateFromAbsolute(next.dateDay).year)}
                </div>
                <div className="text-[11px] text-slate-500">D-{next.dateDay - game.absoluteDay}</div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-black tabular-nums text-sky-300">{next.dateDay - game.absoluteDay}</div>
                <div className="text-[10px] text-slate-500">일 남음</div>
              </div>
            </div>
          ) : (
            <p className="text-[11px] text-slate-500">예정된 선거가 없습니다.</p>
          )}
        </Panel>
      )}

      {e && (
        <Panel
          title={`${electionLabel(e.kind, dateFromAbsolute(e.dateDay).year)} · ${e.kind === 'local' ? '내 지역구' : '전국'}`}
          right={<Chip color={e.phase === 'done' ? '#94A3B8' : '#F59E0B'}>{e.phase === 'done' ? '개표 완료' : `D-${Math.max(0, e.dateDay - game.absoluteDay)}`}</Chip>}
        >
          <div className="mb-2 flex flex-wrap gap-1">
            {e.candidates.map((c) => (
              <Chip key={c.id} color={game.parties.find((p) => p.id === c.partyId)?.color}>
                {c.name} ({game.parties.find((p) => p.id === c.partyId)?.short})
              </Chip>
            ))}
          </div>

          {e.phase !== 'done' && (
            <>
              <div className="space-y-1.5">
                {previewRows(game, e).map((row) => (
                  <div key={row.id}>
                    <div className="mb-0.5 flex justify-between text-[11px]">
                      <span className={cx('text-slate-200', row.isPlayer && 'font-bold text-sky-300')}>
                        {row.name} · {row.party} {row.isPlayer && '★'}
                      </span>
                      <span className="tabular-nums text-slate-300">{row.share.toFixed(1)}%</span>
                    </div>
                    <Bar value={row.share} max={100} height={5} color={row.color} />
                  </div>
                ))}
              </div>
              <div className="mt-1 text-[10px] text-slate-500">※ 예상 득표 (여론 기반 추정)</div>

              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-slate-400">캠페인 자금 {e.campaignFunds}억</span>
                <span className="text-[10px] text-slate-500">· 당 자금 {Math.round(party.funds)}억</span>
                {!e.playerRunning && e.kind === 'presidential' && (
                  <Button
                    variant="primary"
                    disabled={!runStatus.eligible || !runStatus.canDeclare}
                    onClick={run}
                    className="ml-auto"
                    title={runStatus.reason}
                  >
                    {runStatus.canDeclare ? '대선 출마 선언 →' : `대선 출마 (${runStatus.reason})`}
                  </Button>
                )}
                {!e.playerRunning && e.kind === 'local' && (
                  <Button variant="primary" onClick={run} className="ml-auto">
                    지방선거 출마
                  </Button>
                )}
              </div>

              <div className="mt-2 rounded-xl border border-white/10 bg-black/25 p-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="text-[10px] font-semibold text-slate-300">당 자금 → 캠페인 자금 지원</span>
                  <span className="text-[10px] tabular-nums text-slate-500">
                    당 자금 {Math.round(party.funds)}억 · 캠페인 {e.campaignFunds}억
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {CAMPAIGN_FUND_STEPS.map((amount) => {
                    const disabled = party.funds < amount;
                    return (
                      <Button
                        key={amount}
                        onClick={() => fund(amount)}
                        disabled={disabled}
                        className="px-2 py-1 text-[10px]"
                        title={disabled ? `당 자금 ${Math.round(party.funds)}억으로는 부족합니다` : `${amount}억을 캠페인 자금으로 전환`}
                      >
                        +{amount}억 지원
                      </Button>
                    );
                  })}
                  <Button
                    onClick={() => fund(Math.floor(party.funds))}
                    disabled={party.funds < 1}
                    className="px-2 py-1 text-[10px]"
                    title="당 자금 전액을 캠페인 자금으로"
                  >
                    전액 ({Math.round(party.funds)}억)
                  </Button>
                </div>
                <div className="mt-1 text-[9px] leading-relaxed text-slate-500">
                  출마 선언 전에도 쓸 수 있습니다. 전환한 자금은 캠페인(유세·토론·광고)에 쓰이며, 대선 출마 조건의 캠페인 자금으로도 계산됩니다.
                </div>
              </div>

              {e.playerRunning && (
                <div className="mt-2 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
                  {[
                    ['rally', '유세', 8],
                    ['debate', 'TV토론', 15],
                    ['pledge', '공약', 5],
                    ['tour', '순회', 12],
                    ['negative', '네거티브', 10],
                    ['sns', 'SNS', 3],
                  ].map(([id, label, cost]) => (
                    <Button key={String(id)} onClick={() => campaign(String(id))} className="flex-col gap-0 py-1.5 text-[10px]">
                      <span>{label}</span>
                      <span className="text-[9px] text-slate-400">{cost}억</span>
                    </Button>
                  ))}
                </div>
              )}
            </>
          )}

          {e.phase === 'done' && e.result && (
            <div className="mt-2 space-y-1.5">
              <div className={cx('rounded-xl p-2 text-center text-sm font-black', e.result.playerWon ? 'bg-emerald-500/15 text-emerald-300' : 'bg-red-500/15 text-red-300')}>
                {e.result.playerWon ? '당선' : '낙선'} · {e.result.winnerName} ({e.result.rows[0].share.toFixed(1)}%)
              </div>
              {e.result.fraudulent && <div className="text-center text-[11px] text-red-400">부정선거 의혹 · 시민 신뢰 {game.player.trust}</div>}
              {e.result.rows.map((r) => (
                <div key={r.partyId}>
                  <div className="flex justify-between text-[11px]">
                    <span className={cx(r.partyId === game.player.partyId ? 'font-bold text-sky-300' : 'text-slate-300')}>{r.name}</span>
                    <span className="tabular-nums">{r.share.toFixed(1)}%</span>
                  </div>
                  <Bar value={r.share} max={100} height={4} color={game.parties.find((p) => p.id === r.partyId)?.color ?? '#64748B'} />
                </div>
              ))}
              <div className="text-[10px] text-slate-500">투표율 {e.result.turnout}% · {e.result.note}</div>
            </div>
          )}
        </Panel>
      )}

      <Panel
        title="대선 출마 조건"
        right={
          <span className={cx('text-[11px] font-bold', runStatus.eligible ? 'text-emerald-400' : 'text-red-400')}>
            {runStatus.eligible ? (runStatus.canDeclare ? '출마 가능' : '조건 충족') : '미충족'}
          </span>
        }
      >
        <ul className="space-y-1">
          {elig.items.map((i) => (
            <li key={i.label} className="flex items-center justify-between text-[11px]">
              <span className="text-slate-300">{i.label}</span>
              <span className="flex items-center gap-2">
                <span className="tabular-nums text-slate-400">{i.value}</span>
                <span className={cx('rounded px-1 py-0.5 text-[9px]', i.ok ? 'bg-emerald-500/15 text-emerald-300' : 'bg-red-500/15 text-red-300')}>
                  {i.need}
                </span>
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500">
          <span>임기 성과 등급 {gradeOf(game.player.performanceScore)} ({game.player.performanceScore.toFixed(0)}점)</span>
          <span>인지도 {game.player.awareness.toFixed(0)}</span>
        </div>
        <div
          className={cx(
            'mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-[11px]',
            runStatus.eligible ? 'bg-emerald-500/10 text-emerald-200' : 'bg-red-500/10 text-red-200',
          )}
        >
          <span className="font-semibold">
            {runStatus.eligible ? '✓ 대선 출마 조건 충족' : '조건 미달'} — {runStatus.reason}
          </span>
          {runStatus.canDeclare && e?.kind === 'presidential' && (
            <Button variant="primary" onClick={run} className="px-2 py-1 text-[10px]">
              지금 출마 선언
            </Button>
          )}
        </div>
      </Panel>

      {!region.isPlayer && (
        <Panel title="야인 루프 — 권한 없이 정치하기" right={<Chip color="#F59E0B">주 3회</Chip>}>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {[
              ['visit', '지역구 방문', '지지 +0.5%p'],
              ['criticize', '정책 비판', '집권당 -0.6%p'],
              ['interview', '언론 인터뷰', '인지도 +2 (3억)'],
              ['reform', '당 쇄신', '당내 +8, 부패 -2 (30억)'],
              ['volunteer', '현장 활동', '지지 +0.4%p'],
              ['prepare', '전국 순방', '인지도 +3 (12억)'],
            ].map(([id, label, desc]) => (
              <Button key={id} onClick={() => useGame.getState().outlaw(id)} className="flex-col items-start gap-0 py-1.5 text-left text-[10px]">
                <span className="font-semibold">{label}</span>
                <span className="text-[9px] text-slate-400">{desc}</span>
              </Button>
            ))}
          </div>
        </Panel>
      )}

      {lastResult && (
        <Panel title="지난 선거 결과">
          <div className="text-[11px] text-slate-300">
            {electionLabel(lastResult.kind, 2030)} · {lastResult.winnerName} 당선 ({lastResult.rows[0].share.toFixed(1)}%) · 투표율 {lastResult.turnout}%
          </div>
          <div className="mt-1 flex flex-wrap gap-1">
            {lastResult.rows.slice(0, 4).map((r) => (
              <Chip key={r.partyId}>{r.name} {r.share.toFixed(1)}%</Chip>
            ))}
          </div>
        </Panel>
      )}

      <Panel title="내 정치 자산">
        <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
          <div className="rounded-lg bg-black/25 p-2">
            <div className="text-[9px] text-slate-500">인지도</div>
            <div className="font-bold text-slate-100">{game.player.awareness.toFixed(0)}</div>
          </div>
          <div className="rounded-lg bg-black/25 p-2">
            <div className="text-[9px] text-slate-500">당내 지지도</div>
            <div className="font-bold text-slate-100">{party.factionSupport.toFixed(0)}</div>
          </div>
          <div className="rounded-lg bg-black/25 p-2">
            <div className="text-[9px] text-slate-500">당 자금</div>
            <div className="font-bold text-slate-100">{party.funds.toFixed(0)}억</div>
          </div>
        </div>
      </Panel>
    </div>
  );
}

function previewRows(game: GameState, e: ElectionState) {
  const region = game.regions.find((r) => r.id === game.player.regionId)!;
  const rows = e.candidates.map((c) => {
    const support = region.support[c.partyId] ?? 3;
    const coeff = candidateCoeff(c);
    const raw = Math.max(0.2, support * coeff + (e.campaignBonus[c.id] ?? 0));
    return {
      id: c.id,
      name: c.name,
      party: game.parties.find((p) => p.id === c.partyId)?.short ?? c.partyId,
      color: game.parties.find((p) => p.id === c.partyId)?.color ?? '#64748B',
      isPlayer: c.isPlayer,
      raw,
      share: 0,
    };
  });
  const sum = rows.reduce((s, r) => s + r.raw, 0);
  for (const r of rows) r.share = (r.raw / sum) * 100;
  return rows.sort((a, b) => b.share - a.share);
}
