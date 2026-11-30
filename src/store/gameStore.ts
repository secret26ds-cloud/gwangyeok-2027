import { create } from 'zustand';
import type { GameState, Speed, StartOptions } from '../sim/types';
import {
  advanceDay,
  cancelConstruction,
  campaignAction,
  declareCandidacy,
  demolishBuilding,
  firePolicy,
  fundCampaign,
  outlawAction,
  presidentAction,
  reformParty,
  reshuffleHand,
  resolvePending,
  setupGame,
  startConstruction,
  upgradeBuilding,
  addNews,
} from '../sim/engine';
import { loadLocal, saveLocal } from '../sim/save';

export type TabId = 'map' | 'city' | 'policy' | 'election' | 'party';

interface GameStore {
  game: GameState | null;
  tick: number;
  tab: TabId;
  selectedRegion: string | null;
  buildOpen: boolean;
  toast: string | null;
  newsOpen: boolean;
  analyticsOpen: boolean;
  newGame: (opts: StartOptions) => void;
  loadGame: (game: GameState) => void;
  resume: () => GameState | null;
  setTab: (tab: TabId) => void;
  selectRegion: (id: string | null) => void;
  setBuildOpen: (open: boolean) => void;
  setNewsOpen: (open: boolean) => void;
  setAnalyticsOpen: (open: boolean) => void;
  setSpeed: (speed: Speed) => void;
  togglePause: () => void;
  step: () => void;
  runDays: (n: number) => void;
  build: (defId: string) => void;
  upgrade: (uid: string) => void;
  demolish: (uid: string) => void;
  cancelBuild: (uid: string) => void;
  playCard: (policyId: string) => void;
  reshuffle: () => void;
  choose: (uid: string, index: number) => void;
  campaign: (action: string) => void;
  fundCampaign: (amount: number) => void;
  run: () => void;
  outlaw: (action: string) => void;
  president: (policyId: string, regionId?: string) => void;
  reformParty: () => void;
  showToast: (message: string) => void;
  dismissToast: () => void;
  quit: () => void;
}

export const useGame = create<GameStore>((set, get) => ({
  game: null,
  tick: 0,
  tab: 'city',
  selectedRegion: null,
  buildOpen: false,
  toast: null,
  newsOpen: false,
  analyticsOpen: false,

  newGame: (opts) => {
    const game = setupGame(opts);
    saveLocal(game);
    set({ game, tick: 0, tab: 'city', selectedRegion: opts.regionId, buildOpen: false });
  },

  loadGame: (game) => set({ game, tick: get().tick + 1, tab: 'city', selectedRegion: game.player.regionId }),

  resume: () => {
    const game = loadLocal();
    if (game) {
      set({ game, tick: get().tick + 1, selectedRegion: game.player.regionId });
      return game;
    }
    return null;
  },

  setTab: (tab) => set({ tab }),
  selectRegion: (id) => set({ selectedRegion: id }),
  setBuildOpen: (open) => set({ buildOpen: open }),
  setNewsOpen: (open) => set({ newsOpen: open }),
  setAnalyticsOpen: (open) => set({ analyticsOpen: open }),

  setSpeed: (speed) => {
    const game = get().game;
    if (!game) return;
    game.speed = speed;
    game.paused = speed === 0;
    set({ tick: get().tick + 1 });
  },

  togglePause: () => {
    const game = get().game;
    if (!game) return;
    if (game.speed === 0) game.speed = 1;
    game.paused = !game.paused;
    set({ tick: get().tick + 1 });
  },

  step: () => {
    const game = get().game;
    if (!game) return;
    advanceDay(game);
    set({ tick: get().tick + 1 });
  },

  runDays: (n) => {
    const game = get().game;
    if (!game) return;
    for (let i = 0; i < n; i++) {
      advanceDay(game);
      if (game.pending.some((p) => p.pauseGame)) break;
    }
    set({ tick: get().tick + 1 });
  },

  build: (defId) => {
    const game = get().game;
    if (!game) return;
    const r = game.regions.find((x) => x.id === game.player.regionId)!;
    const res = startConstruction(game, r, defId);
    if (!res.ok) get().showToast(res.reason ?? '건설할 수 없습니다');
    else get().showToast('착공했습니다');
    set({ tick: get().tick + 1 });
  },

  upgrade: (uid) => {
    const game = get().game;
    if (!game) return;
    const r = game.regions.find((x) => x.id === game.player.regionId)!;
    const res = upgradeBuilding(game, r, uid);
    if (!res.ok) get().showToast(res.reason ?? '업그레이드 불가');
    else get().showToast('업그레이드 착공');
    set({ tick: get().tick + 1 });
  },

  demolish: (uid) => {
    const game = get().game;
    if (!game) return;
    const r = game.regions.find((x) => x.id === game.player.regionId)!;
    demolishBuilding(game, r, uid);
    set({ tick: get().tick + 1 });
  },

  cancelBuild: (uid) => {
    const game = get().game;
    if (!game) return;
    const r = game.regions.find((x) => x.id === game.player.regionId)!;
    cancelConstruction(game, r, uid);
    set({ tick: get().tick + 1 });
  },

  playCard: (policyId) => {
    const game = get().game;
    if (!game) return;
    const res = firePolicy(game, policyId);
    if (!res.ok) get().showToast(res.reason ?? '발동 실패');
    else get().showToast(res.message ?? '발동');
    set({ tick: get().tick + 1 });
  },

  reshuffle: () => {
    const game = get().game;
    if (!game) return;
    if (game.player.politicalCapital < 10) {
      get().showToast('정치자본 10이 필요합니다');
      return;
    }
    game.player.politicalCapital -= 10;
    reshuffleHand(game, 3);
    get().showToast('덱을 재구성했습니다 (3장 드로우)');
    set({ tick: get().tick + 1 });
  },

  choose: (uid, index) => {
    const game = get().game;
    if (!game) return;
    const msg = resolvePending(game, uid, index);
    get().showToast(msg);
    set({ tick: get().tick + 1 });
  },

  campaign: (action) => {
    const game = get().game;
    if (!game) return;
    const res = campaignAction(game, action);
    get().showToast(res.ok ? res.message ?? '완료' : res.reason ?? '실패');
    set({ tick: get().tick + 1 });
  },

  fundCampaign: (amount) => {
    const game = get().game;
    if (!game) return;
    const res = fundCampaign(game, amount);
    get().showToast(res.ok ? res.message ?? '지원 완료' : res.reason ?? '지원 실패');
    set({ tick: get().tick + 1 });
  },

  run: () => {
    const game = get().game;
    if (!game) return;
    const res = declareCandidacy(game);
    get().showToast(res.ok ? '출마를 선언했습니다' : res.reason ?? '출마 불가');
    set({ tick: get().tick + 1 });
  },

  outlaw: (action) => {
    const game = get().game;
    if (!game) return;
    const res = outlawAction(game, action);
    get().showToast(res.message);
    set({ tick: get().tick + 1 });
  },

  president: (policyId, regionId) => {
    const game = get().game;
    if (!game) return;
    const res = presidentAction(game, policyId, regionId);
    get().showToast(res.message);
    set({ tick: get().tick + 1 });
  },

  reformParty: () => {
    const game = get().game;
    if (!game) return;
    const res = reformParty(game);
    get().showToast(res.message);
    set({ tick: get().tick + 1 });
  },

  showToast: (message) => set({ toast: message }),
  dismissToast: () => set({ toast: null }),

  quit: () => {
    const game = get().game;
    if (game) saveLocal(game);
    set({ game: null, tick: 0 });
  },
}));

/** 자동 저장 (30일) */
export function maybeAutosave(game: GameState) {
  if (game.absoluteDay > 0 && game.absoluteDay % 30 === 0) saveLocal(game);
}

export { addNews };
