import { debounce } from '../shared/dom';
import { useSelectedTextAsArgument } from '../shared/selected-text';
import { executeTemplates } from '../content/template-executor';
import { InputController } from '../content/input-controller';
import { ParamHintManager } from '../content/param-hint';
import { injectCommandStyles } from '../content/styles';
import { SuggestionManager } from '../content/suggestion-manager';
import { refreshSuggestions } from '../content/suggestion-trigger';
import { getElement } from '../shared/dom';
import { ShortcutCommand, ShortcutDispatcher } from '../content/shortcut-dispatcher';

export class TutorialPractice {
  private readonly input = getElement<HTMLInputElement>('practiceInput');
  private readonly shortcuts = new ShortcutDispatcher();

  constructor() {
    injectCommandStyles();
    const suggestions = new SuggestionManager();
    const hints = new ParamHintManager();
    new InputController(suggestions, hints);
    this.input.addEventListener('input', debounce(
      () => refreshSuggestions(this.input, suggestions, hints), 60
    ));
    this.input.addEventListener('keydown', (event) => {
      if (event.altKey && event.code === 'KeyP') {
        event.preventDefault();
        this.runShortcut('execute-prompt');
      } else if (event.altKey && event.code === 'KeyO') {
        event.preventDefault();
        this.runShortcut('use-input-text');
      } else if ((event.ctrlKey || event.metaKey) && event.code === 'Space') {
        event.preventDefault();
        void refreshSuggestions(this.input, suggestions, hints);
      }
    });
    chrome.runtime.onMessage.addListener((message) => {
      if (message?.action !== 'practice-command') return false;
      if (message.command === 'execute-prompt' || message.command === 'use-input-text') {
        this.runShortcut(message.command);
      }
      return false;
    });
  }

  private runShortcut(command: ShortcutCommand): void {
    this.shortcuts.dispatch(command, () => {
      if (command === 'execute-prompt') void executeTemplates(this.input);
      else useSelectedTextAsArgument();
    });
  }
}
