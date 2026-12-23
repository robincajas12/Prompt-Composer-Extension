import { Point, TextTarget } from './types';

export function isTextTarget(target: EventTarget | null): target is TextTarget {
  if (!(target instanceof HTMLElement)) return false;
  return target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target.isContentEditable;
}

export function getTextAndCursor(target: TextTarget): { text: string; cursor: number } {
  if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
    return { text: target.value, cursor: target.selectionStart || 0 };
  }
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return { text: target.textContent || '', cursor: 0 };
  const range = selection.getRangeAt(0);
  const before = range.cloneRange();
  before.selectNodeContents(target);
  before.setEnd(range.startContainer, range.startOffset);
  return { text: target.textContent || '', cursor: before.toString().length };
}

export function getCaretPoint(target: TextTarget): Point | null {
  if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
    const rect = target.getBoundingClientRect();
    return { x: rect.left + 8, y: rect.bottom + 6 };
  }
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return null;
  const range = selection.getRangeAt(0).cloneRange();
  range.collapse(true);
  const rect = range.getClientRects()[0];
  return rect ? { x: rect.left, y: rect.bottom + 6 } : null;
}
