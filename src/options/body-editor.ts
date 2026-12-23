import { getElement } from '../shared/dom';
import { Messages, getMessage } from '../shared/i18n';
import { parseParameterList } from './function-parser';

export class BodyEditor {
  readonly params = getElement<HTMLInputElement>('functionParams');
  readonly body = getElement<HTMLTextAreaElement>('functionBody');
  readonly chips = getElement<HTMLElement>('parameterChips');
  readonly stats = getElement<HTMLElement>('bodyStats');
  readonly preview = getElement<HTMLElement>('functionPreview');
  readonly refresh = getElement<HTMLButtonElement>('refreshPreview');

  constructor(private messages: Messages) {
    this.params.addEventListener('input', () => this.update());
    this.body.addEventListener('input', () => this.update());
    this.refresh.addEventListener('click', () => this.update());
    this.body.addEventListener('keydown', (event) => this.indent(event));
  }

  update(): void {
    this.chips.innerHTML = '';
    parseParameterList(this.params.value).forEach((param) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'parameter-chip';
      button.textContent = `{${param.name}}`;
      button.title = `${param.name}: ${param.type}`;
      button.addEventListener('click', () => this.insertParameter(param.name));
      this.chips.appendChild(button);
    });
    const text = this.body.value;
    const lines = text ? text.split('\n').length : 0;
    this.stats.textContent = `${lines} ${lines === 1 ? 'line' : 'lines'} · ${text.length} chars`;
    this.preview.textContent = this.buildPreview();
  }

  private buildPreview(): string {
    if (!this.body.value.trim()) return getMessage(this.messages, 'previewEmpty');
    let preview = this.body.value.trim();
    parseParameterList(this.params.value).forEach((param) => {
      preview = preview.replace(new RegExp(`\\{${param.name}\\}`, 'g'), `<${param.name}>`);
    });
    return preview;
  }

  private insertParameter(name: string): void {
    const start = this.body.selectionStart;
    const end = this.body.selectionEnd;
    this.body.setRangeText(`{${name}}`, start, end, 'end');
    this.body.focus();
    this.update();
  }

  private indent(event: KeyboardEvent): void {
    if (event.key !== 'Tab') return;
    event.preventDefault();
    this.body.setRangeText('  ', this.body.selectionStart, this.body.selectionEnd, 'end');
    this.update();
  }
}
