import type { GameState, NewsItem } from '../sim/types';
import { useGame } from '../store/gameStore';
import { Modal, cx } from './ui';

const TONE_ICON: Record<string, string> = {
  normal: '📰',
  social: '🔥',
  politics: '⚠️',
  world: '🌍',
  company: '🏭',
  disaster: '🚨',
  good: '✅',
  bad: '🔻',
};

const TONE_COLOR: Record<string, string> = {
  normal: 'text-slate-300',
  social: 'text-orange-300',
  politics: 'text-amber-300',
  world: 'text-sky-300',
  company: 'text-emerald-300',
  disaster: 'text-red-300',
  good: 'text-emerald-300',
  bad: 'text-red-300',
};

export function NewsTicker({ game }: { game: GameState }) {
  const newsOpen = useGame((s) => s.newsOpen);
  const setNewsOpen = useGame((s) => s.setNewsOpen);
  const latest = game.news.slice(0, 8);
  const head = game.news[0];

  return (
    <>
      <div className="border-t border-white/10 bg-[#080F1C]">
        <button
          type="button"
          onClick={() => setNewsOpen(true)}
          className="flex w-full items-center gap-2 px-3 py-1.5 text-left sm:px-4"
        >
          <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-bold text-slate-300">뉴스</span>
          <div className="relative flex-1 overflow-hidden">
            <div className="flex whitespace-nowrap text-[11px] text-slate-300">
              {latest.map((n, i) => (
                <span key={n.id} className={cx('mr-6 inline-flex items-center gap-1', i === 0 ? 'font-semibold' : 'opacity-60')}>
                  <span>{TONE_ICON[n.tone] ?? '📰'}</span>
                  <span>{n.text}</span>
                  <span className="text-slate-600">·</span>
                </span>
              ))}
            </div>
          </div>
          <span className="hidden shrink-0 text-[10px] text-slate-500 sm:block">전체보기</span>
        </button>
        {head && <span className="sr-only">{head.text}</span>}
      </div>

      <Modal open={newsOpen} onClose={() => setNewsOpen(false)} title="뉴스 · 기록" wide>
        <ul className="space-y-1.5">
          {game.news.slice(0, 120).map((n) => (
            <NewsRow key={n.id} item={n} />
          ))}
        </ul>
      </Modal>
    </>
  );
}

function NewsRow({ item }: { item: NewsItem }) {
  return (
    <li className="flex gap-2 rounded-lg bg-white/5 px-2.5 py-1.5">
      <span className="mt-0.5">{TONE_ICON[item.tone] ?? '📰'}</span>
      <div className="min-w-0">
        <div className={cx('text-[12px] leading-snug', TONE_COLOR[item.tone] ?? 'text-slate-300')}>{item.text}</div>
        <div className="text-[9px] text-slate-600">{item.date}</div>
      </div>
    </li>
  );
}
