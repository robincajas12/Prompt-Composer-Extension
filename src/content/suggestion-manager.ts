import { getAvailableFunctions } from '../template-engine';
import { FunctionMetadata } from '../template/types';
import { getMessages, Messages } from '../shared/i18n';
import { InsertionContext, Suggestion, TextTarget } from './types';
import { captureInsertionContext, insertSuggestion } from './suggestion-insert';
import { getFavorites, getUsage } from '../shared/storage';
import { rankSuggestions } from './suggestion-ranker';
import { renderParameterForm } from './parameter-form';
import { getCaretPoint } from './text-editor';
import { SuggestionListView } from './suggestion-list-view';

export class SuggestionManager {
  readonly view = new SuggestionListView(() => this.pick());
  get box() { return this.view.box; }
  get items() { return this.view.items; }
  set items(items: Suggestion[]) { this.view.items = items; }
  get currentIndex() { return this.view.currentIndex; }
  set currentIndex(index: number) { this.view.currentIndex = index; }
  private functions: FunctionMetadata[] = [];
  private messages: Messages = {};
  private insertion?: InsertionContext;
  async open(target: TextTarget, prefix: string): Promise<void> {
    this.insertion = captureInsertionContext(target);
    const functions = await getAvailableFunctions();
    this.functions = functions;
    const favorites = await getFavorites();
    const usage = await getUsage();
    const list = rankSuggestions(functions.map((item) => ({
      name: item.name,
      description: item.description,
    })), prefix, favorites, usage);
    const messages = await getMessages();
    this.messages = messages;
    this.view.render(messages, list);
  }

  async selectFunction(name: string, target: TextTarget): Promise<void> {
    const functions = await getAvailableFunctions();
    this.functions = functions;
    this.messages = await getMessages();
    this.insertion = captureInsertionContext(target);
    const metadata = functions.find((func) => func.name === name);
    if (!metadata) return;
    if (!metadata.parameters.length) {
      insertSuggestion(this.insertion, name, []);
      return;
    }
    const point = getCaretPoint(target);
    if (point) this.box.showAt(point);
    this.showParameterForm(metadata);
  }
  highlight(index: number): void { this.view.highlight(index); }
  pick(): void {
    const suggestion = this.items[this.currentIndex];
    if (!suggestion || !this.insertion) return;
    const metadata = this.functions.find((func) => func.name === suggestion.name);
    if (!metadata?.parameters.length) {
      insertSuggestion(this.insertion, suggestion.name, []);
      this.hide();
      return;
    }
    this.showParameterForm(metadata);
  }

  private showParameterForm(metadata: FunctionMetadata): void {
    const form = renderParameterForm(
      metadata,
      this.messages,
      (args) => {
        if (this.insertion) insertSuggestion(this.insertion, metadata.name, args);
        this.hide();
      },
      () => this.restoreSuggestions()
    );
    this.box.element.replaceChildren(form);
  }

  private restoreSuggestions(): void {
    this.currentIndex = Math.max(0, this.currentIndex);
    this.view.render(this.messages, this.items);
  }

  get isEditingParameters(): boolean {
    return Boolean(this.box.element.querySelector('.pc-parameter-form'));
  }

  cancelParameterForm(): void {
    if (this.isEditingParameters) this.restoreSuggestions();
  }

  showAt(point: import('./types').Point): void {
    this.box.showAt(point);
  }
  hide(): void {
    this.items = [];
    this.currentIndex = -1;
    this.box.hide();
  }
}
