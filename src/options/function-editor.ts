import { CustomFunction } from '../shared/types';
import { getElement } from '../shared/dom';
import { Messages, getMessage } from '../shared/i18n';
import { formatParameterList, isValidFunctionName } from './function-parser';
import { Toast } from './toast';
import { BodyEditor } from './body-editor';

export class FunctionEditor {
  readonly modal = getElement<HTMLElement>('addFunctionModal');
  readonly title = getElement<HTMLElement>('modalTitle');
  readonly name = getElement<HTMLInputElement>('functionName');
  readonly description = getElement<HTMLInputElement>('functionDescription');
  readonly params = getElement<HTMLInputElement>('functionParams');
  readonly body = getElement<HTMLTextAreaElement>('functionBody');
  readonly save = getElement<HTMLButtonElement>('saveFunction');
  readonly cancel = getElement<HTMLButtonElement>('cancelFunction');
  readonly closeButton = getElement<HTMLButtonElement>('closeModalBtn');
  readonly nameError = getElement<HTMLElement>('functionNameError');
  readonly bodyEditor: BodyEditor;
  editingName: string | null = null;

  constructor(private messages: Messages, private toast: Toast) {
    this.bodyEditor = new BodyEditor(messages);
    this.bindEvents();
  }

  open(func?: CustomFunction): void {
    this.clear();
    if (func) {
      this.editingName = func.name;
      this.name.value = func.name;
      this.name.disabled = true;
      this.description.value = func.description || '';
      this.params.value = formatParameterList(func.parameters);
      this.body.value = func.body;
      this.title.textContent = getMessage(this.messages, 'editFunctionHeading');
    } else {
      this.title.textContent = getMessage(this.messages, 'addNewFunctionHeading');
    }
    this.bodyEditor.update();
    this.modal.classList.add('open');
    this.modal.setAttribute('aria-hidden', 'false');
  }

  close(): void {
    this.modal.classList.remove('open');
    this.modal.setAttribute('aria-hidden', 'true');
    this.clear();
  }

  clear(): void {
    this.editingName = null;
    this.name.value = '';
    this.description.value = '';
    this.params.value = '';
    this.body.value = '';
    this.name.disabled = false;
    this.name.classList.remove('input-error');
    this.nameError.textContent = '';
  }

  private bindEvents(): void {
    this.closeButton.addEventListener('click', () => this.close());
    this.cancel.addEventListener('click', () => this.close());
    this.modal.querySelector('.modal-backdrop')?.addEventListener('click', () => this.close());
    this.name.addEventListener('input', () => this.validateName());
  }

  validateName(): boolean {
    const valid = isValidFunctionName(this.name.value.trim());
    this.name.classList.toggle('input-error', !valid);
    this.nameError.textContent = valid ? '' : getMessage(this.messages, 'invalidFunctionName');
    return valid;
  }
}
