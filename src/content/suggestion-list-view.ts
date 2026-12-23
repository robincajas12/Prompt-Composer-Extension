import { getMessage, Messages } from '../shared/i18n';
import { DomBox } from './dom-box';
import { Suggestion } from './types';

export class SuggestionListView {
  readonly box = new DomBox('pcv2-suggestions');
  items: Suggestion[] = [];
  currentIndex = -1;

  constructor(private onPick: () => void) {}

  render(messages: Messages, suggestions: Suggestion[]): void {
    this.items = suggestions;
    this.currentIndex = suggestions.length
      ? Math.min(Math.max(this.currentIndex, 0), suggestions.length - 1)
      : -1;
    const header = document.createElement('div');
    header.className = 'pc-command-header';
    header.innerHTML = `<span>Commands</span><span>${suggestions.length}</span>`;
    this.box.element.replaceChildren(header);
    if (!suggestions.length) {
      const empty = document.createElement('div');
      empty.className = 'pc-command-desc';
      empty.style.padding = '14px';
      empty.textContent = getMessage(messages, 'noSuggestions');
      this.box.element.appendChild(empty);
    } else {
      suggestions.forEach((suggestion, index) => this.renderItem(suggestion, index));
    }
  }

  highlight(index: number): void {
    if (index < 0 || index >= this.items.length) return;
    this.currentIndex = index;
    this.box.element.querySelectorAll<HTMLElement>('.pc-command-item').forEach((item) => {
      item.classList.toggle('active', Number(item.dataset.idx) === index);
    });
    this.box.element.querySelector<HTMLElement>(`.pc-command-item[data-idx="${index}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }

  private renderItem(suggestion: Suggestion, index: number): void {
    const item = document.createElement('div');
    item.className = `pc-command-item${index === this.currentIndex ? ' active' : ''}`;
    item.dataset.idx = String(index);
    item.setAttribute('role', 'option');
    item.innerHTML = '<div><div class="pc-command-name"></div><div class="pc-command-desc"></div></div><span class="pc-command-enter">Enter</span>';
    item.querySelector('.pc-command-name')!.textContent = `$$${suggestion.name}()`;
    item.querySelector('.pc-command-desc')!.textContent = suggestion.description || '';
    item.onmouseover = () => this.highlight(index);
    item.onclick = () => {
      this.highlight(index);
      this.onPick();
    };
    this.box.element.appendChild(item);
  }
}
