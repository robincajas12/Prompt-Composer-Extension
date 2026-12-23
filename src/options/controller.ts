import { getElement } from '../shared/dom';
import { Messages, getMessage } from '../shared/i18n';
import { getCustomFunctions, saveCustomFunctions, setStoredLanguage, toggleFavorite } from '../shared/storage';
import { CustomFunction } from '../shared/types';
import { FunctionEditor } from './function-editor';
import { FunctionList } from './function-list';
import { isValidFunctionName, parseParameterList } from './function-parser';
import { Toast } from './toast';
export class OptionsController {
  readonly language = getElement<HTMLSelectElement>('languageSelector');
  readonly addButton = getElement<HTMLButtonElement>('addFunctionBtn');
  constructor(
    private messages: Messages,
    private editor: FunctionEditor,
    private list: FunctionList,
    private toast: Toast
  ) {
    this.bindEvents();
  }
  async init(): Promise<void> {
    await this.loadLanguage();
    await this.list.load();
  }
  private async loadLanguage(): Promise<void> {
    const result = await chrome.storage.local.get(['userLanguage']);
    const stored = (result as { userLanguage?: string }).userLanguage;
    const browserLang = chrome.i18n.getUILanguage().split('-')[0];
    this.language.value = stored || (['en', 'es'].includes(browserLang) ? browserLang : 'en');
  }
  private bindEvents(): void {
    this.addButton.addEventListener('click', () => this.editor.open());
    this.language.addEventListener('change', () => {
      void setStoredLanguage(this.language.value).then(() => location.reload());
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && this.editor.modal.classList.contains('open')) this.editor.close();
    });
    this.editor.save.addEventListener('click', () => void this.save());
    this.list.list.addEventListener('click', (event) => void this.handleItemClick(event));
  }
  private async save(): Promise<void> {
    const name = this.editor.name.value.trim();
    const body = this.editor.body.value.trim();
    if (!name || !body) {
      this.toast.show(getMessage(this.messages, 'nameAndBodyRequired'));
      if (!name) this.editor.validateName();
      return;
    }
    if (!this.editor.validateName() && !this.editor.editingName) return;
    const parameters = parseParameterList(this.editor.params.value);
    const rawParameters = this.editor.params.value.trim();
    const rawNames = rawParameters
      ? rawParameters.split(',').map((part) => part.split(':')[0].trim())
      : [];
    const hasInvalidParameter = rawNames.some((param) =>
      !/^[A-Za-z][A-Za-z0-9_]*$/.test(param)
    );
    if (rawParameters && (parameters.length === 0 || hasInvalidParameter ||
        rawNames.length !== parameters.length)) {
      this.toast.show(getMessage(this.messages, 'invalidParameterName'));
      return;
    }
    const functions = await getCustomFunctions();
    const finalName = this.editor.editingName || name;
    if (!isValidFunctionName(finalName)) return;
    const customFunction: CustomFunction = {
      name: finalName,
      description: this.editor.description.value.trim(),
      parameters,
      body,
    };
    functions[finalName] = customFunction;
    await saveCustomFunctions(functions);
    this.toast.show(getMessage(this.messages, 'functionSaved'));
    this.editor.close();
    await this.list.load(this.list.search.value);
  }
  private async handleItemClick(event: MouseEvent): Promise<void> {
    const target = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-action]');
    if (!target?.dataset.name) return;
    const name = target.dataset.name;
    const functions = await getCustomFunctions();
    if (target.dataset.action === 'edit') {
      this.editor.open(functions[name]);
      return;
    }
    if (target.dataset.action === 'favorite') {
      await toggleFavorite(name);
      await this.list.load(this.list.search.value);
      return;
    }
    if (target.dataset.action === 'delete' &&
        confirm(getMessage(this.messages, 'confirmDelete', name))) {
      delete functions[name];
      await saveCustomFunctions(functions);
      this.toast.show(getMessage(this.messages, 'functionDeleted'));
      await this.list.load(this.list.search.value);
    }
  }
}
