import { InsertionContext, TextTarget } from './types';
import { setControlledInputValue } from '../shared/dom';

export function captureInsertionContext(target: TextTarget): InsertionContext {
  const { text, cursor } = getTextAndCursor(target);
  const selectedLength = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement
    ? Math.max(0, (target.selectionEnd || cursor) - cursor)
    : window.getSelection()?.toString().length || 0;
  const prefix = text.slice(0, cursor);
  const match = prefix.match(/\$\$\s*[a-zA-Z0-9_]*$/);
  return { target, start: match?.index ?? cursor, end: cursor + selectedLength };
}

export function insertSuggestion(context: InsertionContext, name: string, args: string[]): void {
  const call = `$$${name}(${args.join(', ')})`;
  insertAtOffsets(context.target, context.start, context.end, call);
}

function insertAtOffsets(target: TextTarget, start: number, end: number, value: string): void {
  if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
    setControlledInputValue(target, target.value.slice(0, start) + value + target.value.slice(end));
    const cursor = start + value.length - 1;
    target.focus();
    target.setSelectionRange(cursor, cursor);
    target.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }
  const range = rangeFromTextOffsets(target, start, end);
  if (!range) return;
  range.deleteContents();
  const node = document.createTextNode(value);
  range.insertNode(node);
  const selection = window.getSelection();
  const caret = document.createRange();
  caret.setStart(node, value.length - 1);
  caret.collapse(true);
  selection?.removeAllRanges();
  selection?.addRange(caret);
  target.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: value }));
}

function getTextAndCursor(target: TextTarget): { text: string; cursor: number } {
  if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
    return { text: target.value, cursor: target.selectionStart || 0 };
  }
  const selection = window.getSelection();
  if (!selection?.rangeCount) return { text: target.textContent || '', cursor: 0 };
  const range = selection.getRangeAt(0);
  const before = document.createRange();
  before.selectNodeContents(target);
  before.setEnd(range.startContainer, range.startOffset);
  return { text: target.textContent || '', cursor: before.toString().length };
}

/** Builds a DOM range from character offsets inside `root` (text nodes only). */
function rangeFromTextOffsets(root: Node, start: number, end: number): Range | null {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let count = 0;
  let startNode: Node | null = null;
  let startOffset = 0;
  let endNode: Node | null = null;
  let endOffset = 0;
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const length = node.textContent?.length ?? 0;
    if (!startNode && count + length >= start) {
      startNode = node;
      startOffset = start - count;
    }
    if (!endNode && count + length >= end) {
      endNode = node;
      endOffset = end - count;
      break;
    }
    count += length;
  }
  if (!startNode || !endNode) return null;
  const range = document.createRange();
  range.setStart(startNode, startOffset);
  range.setEnd(endNode, endOffset);
  return range;
}

