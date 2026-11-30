import type { GameState } from './types';
import { migrateGame } from './engine';

export const SAVE_KEY = 'gwangyeok2027.save.v1';
export const SAVE_SLOTS = ['gwangyeok2027.slot1', 'gwangyeok2027.slot2', 'gwangyeok2027.slot3'];

export function serialize(game: GameState): string {
  return JSON.stringify(game);
}

export function deserialize(json: string): GameState {
  const parsed = JSON.parse(json) as GameState;
  if (!parsed || typeof parsed !== 'object' || !parsed.regions) {
    throw new Error('세이브 파일 형식이 올바르지 않습니다');
  }
  if (!parsed.version) parsed.version = 1;
  return migrateGame(parsed);
}

export function saveLocal(game: GameState) {
  try {
    localStorage.setItem(SAVE_KEY, serialize(game));
  } catch {
    // 저장 공간 부족 등은 무시
  }
}

export function loadLocal(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return deserialize(raw);
  } catch {
    return null;
  }
}

export function hasLocalSave(): boolean {
  try {
    return !!localStorage.getItem(SAVE_KEY);
  } catch {
    return false;
  }
}

export function clearLocal() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    /* noop */
  }
}

export function downloadSave(game: GameState) {
  const blob = new Blob([serialize(game)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `gwangyeok2027-${game.date.year}-${String(game.date.month).padStart(2, '0')}-${String(game.date.day).padStart(2, '0')}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function readSaveFile(file: File): Promise<GameState> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        resolve(deserialize(String(reader.result)));
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('파일을 읽을 수 없습니다'));
    reader.readAsText(file);
  });
}
