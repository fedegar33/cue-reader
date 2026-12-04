import { exampleMarkdown } from '../data/example';
import { parseDeck } from './parseDeck';
import { clampPosition } from './navigation';

export interface ReminderSettings { pauseAfterClick: boolean; saveFile: boolean; avoidSilence: boolean }
export interface ReaderSettings { lineNumbers: boolean; smoothScroll: boolean; reminders: ReminderSettings }
export interface ReaderState {
  positionVersion: 2;
  markdown: string;
  index: number;
  blockIndex: number;
  fontSize: number;
  theme: 'dark' | 'light';
  checks: Record<string, boolean>;
  settings: ReaderSettings;
}
export const STORAGE_KEY = 'cue-reader:v1';
export const defaultSettings: ReaderSettings = { lineNumbers: true, smoothScroll: true, reminders: { pauseAfterClick: true, saveFile: true, avoidSilence: true } };
export const defaultState: ReaderState = { positionVersion: 2, markdown: exampleMarkdown, index: 0, blockIndex: 0, fontSize: 26, theme: 'dark', checks: {}, settings: defaultSettings };

const boolean = (value: unknown, fallback: boolean) => typeof value === 'boolean' ? value : fallback;
const naturalNumber = (value: unknown) => typeof value === 'number' && Number.isSafeInteger(value) ? Math.max(0, value) : 0;

/** Keep the existing storage key and migrate v1's card index past references. */
export function restoreState(value: unknown): ReaderState {
  if (!value || typeof value !== 'object') return { ...defaultState };
  const saved = value as Partial<ReaderState>;
  const markdown = typeof saved.markdown === 'string' ? saved.markdown : exampleMarkdown;
  const deck = parseDeck(markdown);
  let index = naturalNumber(saved.index);
  if (saved.positionVersion !== 2) {
    const migrated = deck.cards.findIndex(card => card.sourceIndex >= index);
    index = migrated >= 0 ? migrated : Math.max(0, deck.cards.length - 1);
  }
  const position = clampPosition(deck.cards, { cardIndex: index, blockIndex: naturalNumber(saved.blockIndex) });
  const settings = saved.settings;
  return {
    positionVersion: 2,
    markdown,
    index: position.cardIndex,
    blockIndex: position.blockIndex,
    fontSize: typeof saved.fontSize === 'number' && Number.isFinite(saved.fontSize) ? Math.max(18, Math.min(36, saved.fontSize)) : 26,
    theme: saved.theme === 'light' ? 'light' : 'dark',
    checks: saved.checks && typeof saved.checks === 'object' && !Array.isArray(saved.checks)
      ? Object.fromEntries(Object.entries(saved.checks).filter(([, value]) => typeof value === 'boolean')) as Record<string, boolean> : {},
    settings: {
      lineNumbers: boolean(settings?.lineNumbers, true),
      smoothScroll: boolean(settings?.smoothScroll, true),
      reminders: {
        pauseAfterClick: boolean(settings?.reminders?.pauseAfterClick, true),
        saveFile: boolean(settings?.reminders?.saveFile, true),
        avoidSilence: boolean(settings?.reminders?.avoidSilence, true),
      },
    },
  };
}

export function readState(): ReaderState {
  try { return restoreState(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')); }
  catch { return { ...defaultState }; }
}
