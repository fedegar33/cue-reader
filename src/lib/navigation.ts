import type { ScriptCard } from './scriptTypes';

export interface ReaderPosition { cardIndex: number; blockIndex: number }
const countBlocks = (card: ScriptCard) => Math.max(1, card.blocks.length);

export function clampPosition(cards: ScriptCard[], position: ReaderPosition): ReaderPosition {
  const cardIndex = Math.max(0, Math.min(position.cardIndex, Math.max(0, cards.length - 1)));
  const blockIndex = Math.max(0, Math.min(position.blockIndex, cards[cardIndex] ? countBlocks(cards[cardIndex]) - 1 : 0));
  return { cardIndex, blockIndex };
}

export function moveBlock(cards: ScriptCard[], position: ReaderPosition, direction: 1 | -1): ReaderPosition {
  const current = clampPosition(cards, position);
  const card = cards[current.cardIndex];
  if (!card) return current;
  const nextBlock = current.blockIndex + direction;
  if (nextBlock >= 0 && nextBlock < countBlocks(card)) return { ...current, blockIndex: nextBlock };
  const nextCard = current.cardIndex + direction;
  if (nextCard < 0 || nextCard >= cards.length) return current;
  return { cardIndex: nextCard, blockIndex: direction === 1 ? 0 : countBlocks(cards[nextCard]) - 1 };
}

export function deckProgress(cards: ScriptCard[], position: ReaderPosition) {
  if (!cards.length) return 0;
  const current = clampPosition(cards, position);
  const total = cards.reduce((sum, card) => sum + countBlocks(card), 0);
  const passed = cards.slice(0, current.cardIndex).reduce((sum, card) => sum + countBlocks(card), 0);
  return Math.round((passed + current.blockIndex + 1) / total * 100);
}
