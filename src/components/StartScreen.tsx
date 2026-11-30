import { useEffect, useMemo, useState } from 'react';
import type { DifficultyId, StartOptions } from '../sim/types';
import { REGION_DEFS, REGION_BY_ID } from '../data/regions';
import { CUSTOM_PARTY_ID, NAMED_IDEOLOGIES, PARTY_DEFS, PARTY_COLOR, customPartyProfile } from '../data/parties';
import { BUILDING_BY_ID } from '../data/buildings';
import { DIFFICULTY, INFRA_LABEL } from '../data/balance';
import { Button, Chip, cx, fmt } from './ui';
import { useGame } from '../store/gameStore';
import { hasLocalSave } from '../sim/save';

const STEP_TITLES = ['타이틀', '난이도', '권역 선택', '정당 선택', '여당 결정', '캐릭터'];

export function StartScreen() {
  const newGame = useGame((s) => s.newGame);
  const resume = useGame((s) => s.resume);
  const [step, setStep] = useState(0);
  const [difficulty, setDifficulty] = useState<DifficultyId>('normal');
  const [regionId, setRegionId] = useState('busan');
  const [partyId, setPartyId] = useState('minsa');
  const [rulingPartyId, setRulingPartyId] = useState('minsa');
  const [name, setName] = useState('김한울');
  const [age, setAge] = useState(34);
  const [gender, setGender] = useState<'male' | 'female' | 'none'>('male');
  const [background, setBackground] = useState<'bureaucrat' | 'business' | 'activist'>('bureaucrat');
  const [customName, setCustomName] = useState('한울당');
  const [customBlock, setCustomBlock] = useState<'progressive' | 'conservative'>('progressive');
  const [customIdeology, setCustomIdeology] = useState(NAMED_IDEOLOGIES[0].id);
  const [customSupport, setCustomSupport] = useState(5);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setSaved(hasLocalSave());
  }, []);

  const region = REGION_BY_ID[regionId];
  const isCustom = partyId === CUSTOM_PARTY_ID;
  const customProfile = customPartyProfile(customSupport);
  const selectedIdeology = NAMED_IDEOLOGIES.find((i) => i.id === customIdeology);

  const canNext = useMemo(() => {
    if (step === 3 && isCustom) {
      const okName = /^[가-힣A-Za-z0-9]{1,6}당$/.test(customName.trim());
      return okName;
    }
    if (step === 5) return name.trim().length > 0;
    return true;
  }, [step, isCustom, customName, name]);

  const start = () => {
    const opts: StartOptions = {
      seed: (Date.now() % 1_000_000_000) >>> 0,
      difficulty,
      regionId,
      partyId,
      rulingPartyId,
      characterName: name.trim() || '김한울',
      age,
      gender,
      background,
      customParty: isCustom
        ? { name: customName.trim(), block: customBlock, ideologyId: customIdeology, baseSupport: customSupport }
        : undefined,
    };
    newGame(opts);
  };

  return (
    <div className="min-h-dvh bg-[#070D18] text-slate-100">
      <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-4 py-5 sm:px-6">
        <header className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">🏛️</span>
            <div>
              <div className="text-sm font-black tracking-tight sm:text-base">광역정치 2027</div>
              <div className="text-[10px] text-slate-500">14개 권역 · 실시간 정치 시뮬레이션 · v1.2</div>
            </div>
          </div>
          {step > 0 && (
            <button type="button" onClick={() => setStep(step - 1)} className="rounded-lg px-3 py-1.5 text-xs text-slate-400 hover:bg-white/10">
              ← 이전
            </button>
          )}
        </header>

        <div className="mb-4 flex items-center gap-1.5">
          {STEP_TITLES.map((t, i) => (
            <div key={t} className="flex flex-1 flex-col gap-1">
              <div className={cx('h-1 rounded-full', i <= step ? 'bg-sky-400' : 'bg-white/10')} />
              <span className={cx('hidden text-[9px] sm:block', i === step ? 'text-sky-300' : 'text-slate-500')}>{t}</span>
            </div>
          ))}
        </div>

        <main className="flex-1">
          {step === 0 && (
            <div className="flex h-full flex-col items-center justify-center gap-6 py-10 text-center">
              <div className="animate-pop">
                <h1 className="text-3xl font-black leading-tight tracking-tight sm:text-5xl">
                  광역정치 <span className="text-sky-400">2027</span>
                </h1>
                <p className="mt-3 max-w-md text-sm text-slate-400 sm:text-base">
                  14개 권역 중 한 곳의 시장·도지사이자 정당 대표가 되어
                  <br className="hidden sm:block" /> 4년 임기 동안 도시를 경영하고, 대선에 도전하세요.
                </p>
              </div>
              <div className="grid w-full max-w-md gap-2">
                <Button variant="primary" className="py-3 text-base" onClick={() => setStep(1)}>
                  새 게임
                </Button>
                <Button
                  variant="default"
                  className="py-3 text-base"
                  disabled={!saved}
                  onClick={() => {
                    const game = resume();
                    if (!game) setSaved(false);
                  }}
                >
                  이어하기 {saved ? '' : '(저장 없음)'}
                </Button>
              </div>
              <div className="grid grid-cols-3 gap-2 text-[11px] text-slate-500">
                <div className="rounded-xl bg-white/5 p-3">
                  <div className="text-base font-bold text-slate-200">14</div>권역
                </div>
                <div className="rounded-xl bg-white/5 p-3">
                  <div className="text-base font-bold text-slate-200">68</div>건물
                </div>
                <div className="rounded-xl bg-white/5 p-3">
                  <div className="text-base font-bold text-slate-200">33</div>정책 카드
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div>
              <SectionTitle title="난이도 선택" desc="AI 효율·초기 자금·이벤트 강도가 달라집니다." />
              <div className="grid gap-2 sm:grid-cols-2">
                {Object.values(DIFFICULTY).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDifficulty(d.id)}
                    className={cx(
                      'rounded-2xl border p-4 text-left transition',
                      difficulty === d.id ? 'border-sky-400 bg-sky-500/10' : 'border-white/10 bg-white/5 hover:bg-white/10',
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-base font-bold">{d.name}</span>
                      <span className="text-[11px] text-slate-400">AI ×{d.ai.toFixed(2)}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{d.note}</p>
                    <div className="mt-2 flex gap-3 text-[11px] text-slate-500">
                      <span>초기자금 ×{d.cash}</span>
                      <span>세입 ×{d.income}</span>
                      <span>부정선거 ×{d.fraud}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr]">
              <div>
                <SectionTitle title="권역 선택" desc="14개 권역 중 한 곳. 나머지 13곳은 AI가 경영합니다." />
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {REGION_DEFS.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setRegionId(r.id)}
                      className={cx(
                        'rounded-xl border p-2.5 text-left transition',
                        regionId === r.id ? 'border-sky-400 bg-sky-500/15' : 'border-white/10 bg-white/5 hover:bg-white/10',
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-bold">{r.short}</span>
                        <span className="text-[10px] text-amber-300">{'★'.repeat(r.tier)}{'☆'.repeat(3 - r.tier)}</span>
                      </div>
                      <div className="mt-0.5 truncate text-[10px] text-slate-400">{r.catchphrase}</div>
                      <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500">
                        <span>{r.pop >= 1 ? `${fmt(r.pop)}만` : `${r.pop}만`}</span>
                        <span>{r.income}억/월</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-base font-black">{region.name}</div>
                    <div className="text-[11px] text-sky-300">「{region.catchphrase}」</div>
                  </div>
                  <Chip color="#F59E0B">{'★'.repeat(region.tier)}</Chip>
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {region.tags.map((t) => (
                    <Chip key={t}>{t}</Chip>
                  ))}
                </div>
                <div className="mt-3 grid grid-cols-3 gap-1.5 text-center text-[10px]">
                  <MiniStat label="인구" value={`${fmt(region.pop, 1)}만`} />
                  <MiniStat label="월세입" value={`${region.income}억`} />
                  <MiniStat label="초기현금" value={`${region.cash}억`} />
                </div>
                <div className="mt-3">
                  <div className="mb-1 text-[11px] font-semibold text-slate-300">기반시설</div>
                  <div className="grid grid-cols-3 gap-1 text-[10px] text-slate-400">
                    {Object.entries(region.infra).map(([k, v]) => (
                      <div key={k} className="flex items-center justify-between rounded bg-black/20 px-1.5 py-0.5">
                        <span>{INFRA_LABEL[k as keyof typeof INFRA_LABEL]}</span>
                        <span className={v >= 4 ? 'text-emerald-400' : v >= 2 ? 'text-slate-200' : 'text-red-400'}>{v}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="mt-3">
                  <div className="mb-1 text-[11px] font-semibold text-slate-300">특화 보너스</div>
                  <div className="flex flex-wrap gap-1">
                    {region.bonus.map((b) => (
                      <Chip key={b.label} color="#34D399">
                        {b.label} {b.value}
                      </Chip>
                    ))}
                  </div>
                </div>
                <div className="mt-3">
                  <div className="mb-1 text-[11px] font-semibold text-slate-300">기본 보유 건물</div>
                  <div className="flex flex-wrap gap-1">
                    {region.baseBuildings.map((id, i) => (
                      <span key={`${id}-${i}`} className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] text-slate-300">
                        {BUILDING_BY_ID[id]?.name ?? id}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="mt-3 space-y-1 text-[11px]">
                  <div className="text-emerald-300">강점 · {region.strengths.join(', ')}</div>
                  <div className="text-red-300">약점 · {region.weaknesses.join(', ')}</div>
                  <div className="text-slate-400">힌트 · {region.hint}</div>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <SectionTitle title="정당 선택" desc="이념과 지지 기반이 게임의 출발점을 바꿉니다." />
              <div className="grid gap-2 sm:grid-cols-2">
                {PARTY_DEFS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPartyId(p.id)}
                    className={cx(
                      'rounded-2xl border p-3 text-left transition',
                      partyId === p.id ? 'border-sky-400 bg-sky-500/10' : 'border-white/10 bg-white/5 hover:bg-white/10',
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-sm font-bold">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />
                        {p.name}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {p.block === 'progressive' ? '진보' : p.block === 'conservative' ? '보수' : p.block === 'balanced' ? '균형' : '무이념'}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">{p.trait}</p>
                    <div className="mt-1.5 flex gap-2 text-[10px] text-slate-500">
                      <span>지지 {p.support}%</span>
                      <span>부패 {p.corruption}</span>
                      <span>자금 {p.funds}억</span>
                      <span>조직 {p.organization}</span>
                    </div>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setPartyId(CUSTOM_PARTY_ID)}
                  className={cx(
                    'rounded-2xl border p-3 text-left transition',
                    partyId === CUSTOM_PARTY_ID ? 'border-violet-400 bg-violet-500/10' : 'border-dashed border-white/20 bg-white/5 hover:bg-white/10',
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-sm font-bold">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: PARTY_COLOR.custom }} />
                      직접 창당
                    </span>
                    <span className="text-[10px] text-violet-300">○○당</span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">당명·이념·지지기반(1~10%)을 직접 정합니다.</p>
                </button>
              </div>

              {isCustom && (
                <div className="mt-3 rounded-2xl border border-violet-400/40 bg-violet-500/5 p-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block">
                      <span className="mb-1 block text-[11px] text-slate-300">당명 (한글 1~6자 + "당")</span>
                      <input
                        value={customName}
                        onChange={(e) => setCustomName(e.target.value)}
                        className="w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2 text-sm outline-none focus:border-violet-400"
                        placeholder="한울당"
                      />
                      {!/^[가-힣A-Za-z0-9]{1,6}당$/.test(customName.trim()) && (
                        <span className="mt-1 block text-[10px] text-red-400">"○○당" 형식으로 입력하세요 (예: 한울당)</span>
                      )}
                    </label>
                    <div>
                      <span className="mb-1 block text-[11px] text-slate-300">대분류</span>
                      <div className="flex gap-2">
                        {(['progressive', 'conservative'] as const).map((b) => (
                          <button
                            key={b}
                            type="button"
                            onClick={() => {
                              setCustomBlock(b);
                              const first = NAMED_IDEOLOGIES.find((i) => i.block === b);
                              if (first) setCustomIdeology(first.id);
                            }}
                            className={cx(
                              'flex-1 rounded-xl border px-2 py-2 text-xs',
                              customBlock === b ? 'border-violet-400 bg-violet-500/20' : 'border-white/10 bg-white/5',
                            )}
                          >
                            {b === 'progressive' ? '진보' : '보수'}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="mt-3">
                    <span className="mb-1 block text-[11px] text-slate-300">네임드 이념</span>
                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                      {NAMED_IDEOLOGIES.filter((i) => i.block === customBlock || i.block === 'balanced').map((i) => (
                        <button
                          key={i.id}
                          type="button"
                          onClick={() => setCustomIdeology(i.id)}
                          className={cx(
                            'rounded-lg border px-2 py-1.5 text-left text-[11px]',
                            customIdeology === i.id ? 'border-violet-400 bg-violet-500/20' : 'border-white/10 bg-white/5',
                          )}
                        >
                          <div className="font-semibold">{i.name}</div>
                          <div className="text-[9px] text-slate-400">{i.effect}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="mt-3">
                    <div className="mb-1 flex items-center justify-between text-[11px] text-slate-300">
                      <span>지지기반</span>
                      <span className="font-bold text-violet-300">{customSupport}%</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={10}
                      value={customSupport}
                      onChange={(e) => setCustomSupport(Number(e.target.value))}
                      className="w-full accent-violet-400"
                    />
                    <div className="mt-1 grid grid-cols-3 gap-1 text-[10px] text-slate-400">
                      <span>당자금 {customProfile.funds}억</span>
                      <span>인지도 {customProfile.awareness}</span>
                      <span>조직력 25</span>
                    </div>
                    <div className="mt-1 text-[10px] text-amber-300">{customProfile.note}</div>
                    {selectedIdeology && <div className="mt-1 text-[10px] text-slate-400">이념 효과 · {selectedIdeology.effect}</div>}
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 4 && (
            <div>
              <SectionTitle title="초기 여당 결정" desc="2027년 6월, 이미 집권 여당이 존재합니다. 세계의 초기값이 달라집니다." />
              <div className="grid gap-2 sm:grid-cols-2">
                {PARTY_DEFS.filter((p) => p.id === 'minsa' || p.id === 'yusu').map((p) => {
                  const prog = p.id === 'minsa';
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setRulingPartyId(p.id)}
                      className={cx(
                        'rounded-2xl border p-4 text-left transition',
                        rulingPartyId === p.id ? 'border-sky-400 bg-sky-500/10' : 'border-white/10 bg-white/5 hover:bg-white/10',
                      )}
                    >
                      <div className="flex items-center gap-2 text-sm font-bold">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />
                        {p.name} 여당
                      </div>
                      <ul className="mt-2 space-y-1 text-[11px] text-slate-400">
                        <li>전국 여론: {prog ? '진보 +4%p, 보수 -4%p' : '보수 +4%p, 진보 -4%p'}</li>
                        <li>국정 기조: {prog ? '복지 카드 비용 -15%, 규제 카드 +15%' : '산업 카드 비용 -15%, 환경 카드 +15%'}</li>
                        <li>초기 부패도: {prog ? '민사당 32 · 유수당 26' : '민사당 26 · 유수당 32'}</li>
                        <li>여당 소속이면 인지도 +15, 교부금 +5%</li>
                      </ul>
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 rounded-xl bg-white/5 p-3 text-[11px] text-slate-400">
                플레이어 정당과 여당이 달라도 됩니다. 야당 시장은 <span className="text-amber-300">교부금 -8%</span> 페널티가 있지만,
                정부 비판과 대선 반사이익을 노릴 수 있습니다.
              </p>
            </div>
          )}

          {step === 5 && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <SectionTitle title="캐릭터" desc="이름·나이·이력이 능력치와 출마 자격을 바꿉니다." />
                <label className="block">
                  <span className="mb-1 block text-[11px] text-slate-300">이름</span>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2 text-sm outline-none focus:border-sky-400"
                  />
                </label>
                <label className="mt-3 block">
                  <span className="mb-1 flex items-center justify-between text-[11px] text-slate-300">
                    <span>나이</span>
                    <span className="font-bold text-sky-300">{age}세</span>
                  </span>
                  <input type="range" min={30} max={62} value={age} onChange={(e) => setAge(Number(e.target.value))} className="w-full accent-sky-400" />
                  <span className="mt-1 block text-[10px] text-slate-500">
                    {age < 40 ? '40세 미만 — 대선 출마 불가, 초기 인지도 -10, 성장 +10%' : age >= 55 ? '55세 이상 — 인지도 +10, 행동력 -1' : '균형 구간'}
                  </span>
                </label>
                <div className="mt-3">
                  <span className="mb-1 block text-[11px] text-slate-300">성별</span>
                  <div className="flex gap-2">
                    {([
                      ['male', '남'],
                      ['female', '여'],
                      ['none', '선택 안 함'],
                    ] as const).map(([v, label]) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setGender(v)}
                        className={cx('flex-1 rounded-xl border px-2 py-2 text-xs', gender === v ? 'border-sky-400 bg-sky-500/20' : 'border-white/10 bg-white/5')}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div>
                <SectionTitle title="이력" desc="세 가지 중 하나." />
                <div className="space-y-2">
                  {[
                    { id: 'bureaucrat' as const, name: '행정관료', desc: '건설비 -8%, 초기 지지율 -3%p (정치 신인)' },
                    { id: 'business' as const, name: '기업인', desc: '월 세입 +6%, 노동계 지지 -5, 부패 리스크 +5' },
                    { id: 'activist' as const, name: '시민운동가', desc: '정치자본 +2/월, 기업유치 성공률 -10%' },
                  ].map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setBackground(b.id)}
                      className={cx(
                        'w-full rounded-xl border p-3 text-left transition',
                        background === b.id ? 'border-sky-400 bg-sky-500/10' : 'border-white/10 bg-white/5 hover:bg-white/10',
                      )}
                    >
                      <div className="text-sm font-bold">{b.name}</div>
                      <div className="text-[11px] text-slate-400">{b.desc}</div>
                    </button>
                  ))}
                </div>
                <div className="mt-3 rounded-xl bg-white/5 p-3 text-[11px] text-slate-400">
                  <div className="mb-1 font-semibold text-slate-200">시작 정보</div>
                  <div>
                    {REGION_BY_ID[regionId].name} · {isCustom ? customName : PARTY_DEFS.find((p) => p.id === partyId)?.name} ·{' '}
                    {DIFFICULTY[difficulty].name}
                  </div>
                  <div className="text-slate-500">첫 지방선거 2030-06-05 · 첫 대선 2032-03-03</div>
                </div>
              </div>
            </div>
          )}
        </main>

        <footer className="sticky bottom-0 mt-4 flex items-center justify-between gap-2 border-t border-white/10 bg-[#070D18]/95 py-3 backdrop-blur">
          <span className="text-[11px] text-slate-500">{step > 0 ? STEP_TITLES[step] : '게임 시작 전'}</span>
          {step > 0 && step < 5 && (
            <Button variant="primary" disabled={!canNext} onClick={() => setStep(step + 1)} className="px-5">
              다음 →
            </Button>
          )}
          {step === 5 && (
            <Button variant="primary" disabled={!canNext} onClick={start} className="px-5">
              2027년 6월 1일 시작
            </Button>
          )}
        </footer>
      </div>
    </div>
  );
}

function SectionTitle({ title, desc }: { title: string; desc?: string }) {
  return (
    <div className="mb-2">
      <h2 className="text-sm font-bold text-slate-100 sm:text-base">{title}</h2>
      {desc && <p className="text-[11px] text-slate-500">{desc}</p>}
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-black/25 px-1 py-1.5">
      <div className="text-[9px] text-slate-500">{label}</div>
      <div className="text-[11px] font-semibold text-slate-200">{value}</div>
    </div>
  );
}
