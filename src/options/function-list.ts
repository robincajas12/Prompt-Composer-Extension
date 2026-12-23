import { CustomFunction, CustomFunctionMap } from '../shared/types';
import { escapeHtml, getElement } from '../shared/dom';
import { Messages, getMessage } from '../shared/i18n';
import { getCustomFunctions, getFavorites } from '../shared/storage';

export class FunctionList {
  readonly list = getElement<HTMLElement>('functionsList');
  readonly count = getElement<HTMLElement>('functionCount');
  readonly search = getElement<HTMLInputElement>('functionSearch');

  constructor(private messages: Messages) {
    this.search.addEventListener('input', () => void this.load(this.search.value));
  }

  async load(filter = ''): Promise<void> {
    const functions = await getCustomFunctions();
    const favorites = await getFavorites();
    const names = Object.keys(functions).sort((a, b) => a.localeCompare(b));
    const search = filter.trim().toLowerCase();
    const visible = names.filter((name) =>
      this.matches(functions[name], name, search)
    );
    this.count.textContent = `${visible.length} / ${names.length}`;
    this.list.innerHTML = '';
    if (names.length === 0) {
      this.renderEmpty('noFunctionsDefined', 'emptyFunctionsHint');
    } else if (visible.length === 0) {
      this.renderEmpty('noSearchResults');
    } else {
      visible.forEach((name) => this.renderItem(functions, name, favorites.includes(name)));
    }
  }

  private matches(func: CustomFunction, name: string, search: string): boolean {
    if (!search) return true;
    return `${name} ${func.description || ''} ${func.body}`.toLowerCase().includes(search);
  }

  private renderEmpty(messageKey: string, hintKey?: string): void {
    const message = escapeHtml(getMessage(this.messages, messageKey));
    const hint = hintKey
      ? `<span>${escapeHtml(getMessage(this.messages, hintKey))}</span>`
      : '';
    this.list.innerHTML = `<div class="empty-state"><strong>${message}</strong>${hint}</div>`;
  }

  private renderItem(functions: CustomFunctionMap, name: string, favorite: boolean): void {
    const func = functions[name];
    const parameters = func.parameters.map((param) => `${param.name}:${param.type}`).join(', ');
    const item = document.createElement('article');
    item.className = 'function-item';
    item.innerHTML = `
      <div>
        <h3><code>$$${escapeHtml(func.name)}()</code></h3>
        <p>${escapeHtml(getMessage(this.messages, 'descriptionLabel'))}${escapeHtml(func.description || getMessage(this.messages, 'notAvailable'))}</p>
        <p>${escapeHtml(getMessage(this.messages, 'parametersLabel'))}${escapeHtml(parameters || getMessage(this.messages, 'none'))}</p>
        <code>${escapeHtml(func.body)}</code>
      </div>
      <div class="item-actions">
        <button type="button" class="favorite-btn" data-action="favorite" data-name="${escapeHtml(func.name)}" aria-label="${escapeHtml(getMessage(this.messages, 'favoriteButton'))}" aria-pressed="${favorite}">${favorite ? '★' : '☆'}</button>
        <button type="button" class="edit-btn" data-action="edit" data-name="${escapeHtml(func.name)}">${escapeHtml(getMessage(this.messages, 'editButton'))}</button>
        <button type="button" class="delete-btn" data-action="delete" data-name="${escapeHtml(func.name)}" aria-label="${escapeHtml(getMessage(this.messages, 'deleteButton'))}">&times;</button>
      </div>`;
    this.list.appendChild(item);
  }
}
