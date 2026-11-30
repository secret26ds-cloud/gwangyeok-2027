// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react-dom/test-utils';
import { createRoot, Root } from 'react-dom/client';
import React from 'react';
import App from '../App';
import { useGame } from '../store/gameStore';

// jsdom 환경에서 실제로 화면을 마운트해 렌더 오류가 없는지 확인한다.
(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

function clickText(text: string) {
  const nodes = Array.from(container.querySelectorAll('button'));
  const target = nodes.find((b) => (b.textContent ?? '').includes(text));
  if (!target) throw new Error(`버튼을 찾을 수 없음: ${text}`);
  act(() => {
    target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
}

beforeEach(() => {
  useGame.setState({ game: null, tick: 0, tab: 'city', selectedRegion: null, buildOpen: false, toast: null });
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe('앱 렌더링 스모크 테스트', () => {
  it('타이틀 화면이 렌더링된다', () => {
    act(() => root.render(React.createElement(App)));
    expect(container.textContent).toContain('광역정치');
    expect(container.textContent).toContain('새 게임');
  });

  it('시작 마법사를 끝까지 진행해 게임 화면에 들어간다', () => {
    act(() => root.render(React.createElement(App)));
    clickText('새 게임');
    expect(container.textContent).toContain('난이도 선택');
    clickText('다음');
    expect(container.textContent).toContain('권역 선택');
    clickText('부산');
    clickText('다음');
    expect(container.textContent).toContain('정당 선택');
    clickText('민사당');
    clickText('다음');
    expect(container.textContent).toContain('초기 여당');
    clickText('다음');
    expect(container.textContent).toContain('캐릭터');
    clickText('2027년 6월 1일 시작');

    const game = useGame.getState().game;
    expect(game).toBeTruthy();
    expect(game!.regions).toHaveLength(14);
    expect(container.textContent).toContain('부산광역시권');
    expect(container.textContent).toContain('내 도시');
    // 상단바·티커가 함께 렌더링된다
    expect(container.textContent).toContain('정치자본');
    expect(container.textContent).toContain('뉴스');
  });

  it('게임 화면에서 탭 이동·건설 모달·카드 발동이 동작한다', () => {
    act(() => root.render(React.createElement(App)));
    clickText('새 게임');
    clickText('다음');
    clickText('세종');
    clickText('다음');
    clickText('민사당');
    clickText('다음');
    clickText('다음');
    clickText('2027년 6월 1일 시작');

    // 탭 이동
    clickText('전국');
    expect(container.textContent).toContain('대한민국 14개 권역');
    clickText('정책');
    expect(container.textContent).toContain('정치자본');
    clickText('내 도시');

    // 건설 모달 열기
    clickText('건설');
    expect(container.textContent).toContain('산업');
    expect(container.textContent).toContain('아파트 단지');

    // 실제 상태 조작 (모달 닫고 건설)
    const game = useGame.getState().game!;
    const before = game.regions.find((r) => r.id === 'sejong')!.constructions.length;
    act(() => {
      useGame.getState().build('B01');
    });
    expect(useGame.getState().game!.regions.find((r) => r.id === 'sejong')!.constructions.length).toBe(before + 1);

    // 정책 카드 발동
    const g = useGame.getState().game!;
    g.player.politicalCapital = 100;
    g.regions.find((r) => r.id === 'sejong')!.cash = 5000;
    const handCard = g.hand.find((h) => !!h)!;
    act(() => {
      useGame.getState().playCard(handCard);
    });
    expect(useGame.getState().game!.hand.includes(handCard)).toBe(false);

    // 하루 진행
    const day = useGame.getState().game!.absoluteDay;
    act(() => {
      useGame.getState().step();
    });
    expect(useGame.getState().game!.absoluteDay).toBe(day + 1);
  });

  it('로그인 없이 localStorage 자동 저장 키가 만들어진다', () => {
    act(() => root.render(React.createElement(App)));
    clickText('새 게임');
    clickText('다음');
    clickText('제주');
    clickText('다음');
    clickText('녹색시대당');
    clickText('다음');
    clickText('다음');
    clickText('2027년 6월 1일 시작');
    expect(window.localStorage.getItem('gwangyeok2027.save.v1')).toBeTruthy();
  });
});
