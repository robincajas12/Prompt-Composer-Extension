import { SuggestionManager } from './suggestion-manager';
import { ParamHintManager } from './param-hint';

export class InputController {
  constructor(
    private suggestions: SuggestionManager,
    private hints: ParamHintManager
  ) {
    this.bind();
  }

  private bind(): void {
    document.addEventListener('keydown', (event) => this.onKeyDown(event));
    ['scroll', 'resize'].forEach((name) => {
      window.addEventListener(name, () => this.hide(), { passive: true });
    });
    document.addEventListener('click', (event) => this.onDocumentClick(event));
  }

  private onKeyDown(event: KeyboardEvent): void {
    if (!this.suggestions.box.element.style.display ||
        this.suggestions.box.element.style.display === 'none') return;
    if (this.suggestions.isEditingParameters) {
      if (event.key === 'Escape') {
        event.preventDefault();
        this.suggestions.cancelParameterForm();
      }
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.suggestions.highlight(Math.min(this.suggestions.items.length - 1,
        this.suggestions.currentIndex + 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.suggestions.highlight(Math.max(0, this.suggestions.currentIndex - 1));
    } else if (event.key === 'Home') {
      event.preventDefault();
      this.suggestions.highlight(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      this.suggestions.highlight(this.suggestions.items.length - 1);
    } else if (event.key === 'PageUp') {
      event.preventDefault();
      this.suggestions.highlight(Math.max(0, this.suggestions.currentIndex - 5));
    } else if (event.key === 'PageDown') {
      event.preventDefault();
      this.suggestions.highlight(Math.min(this.suggestions.items.length - 1,
        this.suggestions.currentIndex + 5));
    } else if (['Enter', 'Tab', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
      this.suggestions.pick();
    } else if (event.key === 'Escape') this.hide();
  }

  private onDocumentClick(event: MouseEvent): void {
    const node = event.target as Node;
    if (this.suggestions.box.contains(node) || this.hints.box.contains(node)) return;
    this.hide();
  }

  private hide(): void {
    this.suggestions.hide();
    this.hints.hide();
  }
}
