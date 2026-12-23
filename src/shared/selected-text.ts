import { setControlledInputValue } from './dom';

/**
 * Alt+O: turns the selection of the focused field into a quoted string ready
 * to be used as a template argument, e.g. `$$withTask(` + "write an essay" →
 * `$$withTask('write an essay')`. Falls back to the selection made on the page
 * when the field itself has no selection. Escapes quotes, backslashes and
 * newlines so the result parses as a single argument.
 *
 * Runs inside the page (content-script world), so it must stay free of
 * background-only APIs.
 */
export function useSelectedTextAsArgument(): boolean {
  const active = document.activeElement as HTMLElement | null;
  if (!active) return false;
  const textField = active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement;
  if (!textField && !active.isContentEditable) return false;
  if (textField) return replaceTextFieldSelection(active as HTMLInputElement | HTMLTextAreaElement);
  return replaceEditableSelection(active);
}

function quoteSelection(value: string): string {
  return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")
    .replace(/\r?\n/g, '\\n')}'`;
}

function replaceTextFieldSelection(field: HTMLInputElement | HTMLTextAreaElement): boolean {
  let start = 0;
  let end = 0;
  try {
    start = field.selectionStart ?? 0;
    end = field.selectionEnd ?? 0;
  } catch {
    // Inputs such as <input type="number"> do not support selection.
    return false;
  }
  const selected = field.value.slice(start, end) || window.getSelection()?.toString() || '';
  if (!selected) return false;
  const quoted = quoteSelection(selected);
  setControlledInputValue(field, field.value.slice(0, start) + quoted + field.value.slice(end));
  try {
    field.setSelectionRange(start + quoted.length, start + quoted.length);
  } catch {
    // Selection-less inputs: the value is still updated.
  }
  field.dispatchEvent(new Event('input', { bubbles: true }));
  return true;
}

function replaceEditableSelection(active: HTMLElement): boolean {
  const selection = window.getSelection();
  const selected = selection?.toString() || '';
  if (!selected || !selection || !selection.rangeCount) return false;
  const quoted = quoteSelection(selected);
  const range = selection.getRangeAt(0);
  range.deleteContents();
  const node = document.createTextNode(quoted);
  range.insertNode(node);
  range.setStartAfter(node);
  range.collapse(true);
  selection.removeAllRanges();
  selection.addRange(range);
  active.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: quoted }));
  return true;
}
