import { debounce } from './shared/dom';
import { useSelectedTextAsArgument } from './shared/selected-text';
import { injectCommandStyles } from './content/styles';
import { SuggestionManager } from './content/suggestion-manager';
import { ParamHintManager } from './content/param-hint';
import { isTextTarget } from './content/text-editor';
import { TextTarget } from './content/types';
import { InputController } from './content/input-controller';
import { executeTemplates } from './content/template-executor';
import { refreshSuggestions } from './content/suggestion-trigger';

injectCommandStyles();
const suggestions = new SuggestionManager();
const paramHints = new ParamHintManager();

const onInput = debounce(async (event: Event) => {
  await refreshSuggestions(event.target, suggestions, paramHints);
}, 60);

document.addEventListener('input', onInput);
document.addEventListener('keydown', async (event) => {
  if ((event.ctrlKey || event.metaKey) && event.code === 'Space') {
    const active = document.activeElement;
    if (isTextTarget(active)) {
      event.preventDefault();
      await refreshSuggestions(active, suggestions, paramHints);
    }
    return;
  }
});
new InputController(suggestions, paramHints);

chrome.runtime.onMessage.addListener(async (request) => {
  if (request.action === 'use-input-text') {
    useSelectedTextAsArgument();
    return true;
  }
  if (request.action === 'insert-function' && typeof request.name === 'string') {
    const active = document.activeElement;
    if (isTextTarget(active)) await suggestions.selectFunction(request.name, active);
    return true;
  }
  if (request.action !== 'execute-prompt') return true;
  const active = document.activeElement as TextTarget | null;
  if (active) await executeTemplates(active);
  return true;
});
