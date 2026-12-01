import { exampleMarkdown } from '../data/example';

export interface ReaderState {
  markdown: string;
  index: number;
  fontSize: number;
  theme: 'dark' | 'light';
  checks: Record<string, boolean>;
}
export const STORAGE_KEY = 'cue-reader:v1';
export const defaultState: ReaderState = { markdown: exampleMarkdown, index: 0, fontSize: 26, theme: 'dark', checks: {} };

export function readState(): ReaderState {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (!saved || typeof saved !== 'object') return { ...defaultState };
    return {
      markdown: typeof saved.markdown === 'string' ? saved.markdown : exampleMarkdown,
      index: Number.isInteger(saved.index) ? Math.max(0, saved.index) : 0,
      fontSize: typeof saved.fontSize === 'number' && Number.isFinite(saved.fontSize) ? Math.max(18, Math.min(36, saved.fontSize)) : 26,
      theme: saved.theme === 'light' ? 'light' : 'dark',
      checks: saved.checks && typeof saved.checks === 'object' && !Array.isArray(saved.checks)
        ? Object.fromEntries(Object.entries(saved.checks).filter(([, v]) => typeof v === 'boolean')) as Record<string, boolean> : {},
    };
  } catch { return { ...defaultState }; }
}
