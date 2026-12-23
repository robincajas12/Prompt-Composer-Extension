import { debounce } from '../shared/dom';
import { useSelectedTextAsArgument } from '../shared/selected-text';
import { executeTemplates } from '../content/template-executor';
import { InputController } from '../content/input-controller';
import { ParamHintManager } from '../content/param-hint';
import { injectCommandStyles } from '../content/styles';
import { SuggestionManager } from '../content/suggestion-manager';
import { refreshSuggestions } from '../content/suggestion-trigger';
import { getElement } from '../shared/dom';

export class TutorialPractice {
  private readonly input = getElement<HTMLInputElement>('practiceInput');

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
        void executeTemplates(this.input);
      } else if (event.altKey && event.code === 'KeyO') {
        event.preventDefault();
        useSelectedTextAsArgument();
      } else if ((event.ctrlKey || event.metaKey) && event.code === 'Space') {
        event.preventDefault();
        void refreshSuggestions(this.input, suggestions, hints);
      }
    });
  }
}
