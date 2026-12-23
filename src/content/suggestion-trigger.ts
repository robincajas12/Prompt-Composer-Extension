import { getCaretPoint, getTextAndCursor, isTextTarget } from './text-editor';
import { ParamHintManager } from './param-hint';
import { SuggestionManager } from './suggestion-manager';

export async function refreshSuggestions(
  target: EventTarget | null,
  suggestions: SuggestionManager,
  hints: ParamHintManager
): Promise<void> {
  if (target instanceof Node &&
      (suggestions.box.contains(target) || hints.box.contains(target))) return;
  if (!isTextTarget(target)) {
    suggestions.hide();
    hints.hide();
    return;
  }
  const { text, cursor } = getTextAndCursor(target);
  const before = text.slice(0, cursor);
  const call = before.match(/\$\$\s*([a-zA-Z0-9_]+)\s*\(([^)]*)$/);
  if (call) {
    suggestions.hide();
    const point = getCaretPoint(target);
    if (point) await hints.open(target, call[1], call[2] || '', point);
    return;
  }
  const name = before.match(/\$\$\s*([a-zA-Z0-9_]*)$/);
  if (!name) {
    suggestions.hide();
    hints.hide();
    return;
  }
  hints.hide();
  const point = getCaretPoint(target);
  if (!point) return;
  await suggestions.open(target, name[1]);
  suggestions.showAt(point);
}
