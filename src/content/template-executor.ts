import { TextTarget } from './types';
import { findTemplateCalls } from './template-calls';
import { processTemplate } from '../template-engine';
import { setControlledInputValue } from '../shared/dom';
import { recordUsage } from '../shared/storage';

export async function executeTemplates(target: TextTarget): Promise<void> {
  const text = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement
    ? target.value
    : target.isContentEditable ? target.textContent : null;
  if (text == null) return;
  const calls = findTemplateCalls(text);
  const results = await Promise.all(calls.map(async (call) => ({
    full: call.full,
    output: await processTemplate(call.name, call.params),
  })));
  let newText = text;
  results.forEach((result) => {
    if (result.output) {
      newText = newText.replace(result.full, () => result.output);
      const name = result.full.match(/\$\$\s*([a-zA-Z0-9_]+)/)?.[1];
      if (name) void recordUsage(name);
    }
  });
  if (newText !== text) replaceText(target, newText);
}

function replaceText(target: TextTarget, text: string): void {
  if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
    setControlledInputValue(target, text);
    target.setSelectionRange(text.length, text.length);
  } else {
    const range = document.createRange();
    range.selectNodeContents(target);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    let handled = false;
    try { handled = document.execCommand('insertText', false, text); } catch {}
    if (!handled) target.textContent = text;
  }
  target.dispatchEvent(new Event('input', { bubbles: true }));
}
