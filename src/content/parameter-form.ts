import { getMessage, Messages } from '../shared/i18n';
import { FunctionMetadata, ParameterMetadata } from '../template/types';

export function renderParameterForm(
  metadata: FunctionMetadata,
  messages: Messages,
  submit: (args: string[]) => void,
  cancel: () => void
): HTMLElement {
  const form = document.createElement('form');
  form.className = 'pc-parameter-form';
  const title = document.createElement('strong');
  title.textContent = getMessage(messages, 'parameterFormTitle', metadata.name);
  form.appendChild(title);
  metadata.parameters.forEach((parameter, index) =>
    form.appendChild(createField(parameter, index, messages))
  );
  const error = document.createElement('div');
  error.className = 'pc-parameter-error';
  form.appendChild(error);
  const actions = document.createElement('div');
  actions.className = 'pc-parameter-actions';
  actions.append(
    createButton(getMessage(messages, 'parameterFormCancel'), 'button', cancel),
    createButton(getMessage(messages, 'parameterFormInsert'), 'submit')
  );
  form.appendChild(actions);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    try {
      submit(metadata.parameters.map((parameter, index) =>
        serialize(form.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[data-param="${index}"]`)?.value || '', parameter)
      ));
    } catch {
      error.textContent = getMessage(messages, 'parameterFormInvalid');
    }
  });
  window.setTimeout(() => form.querySelector<HTMLElement>('[data-param]')?.focus(), 0);
  return form;
}

function createField(parameter: ParameterMetadata, index: number, messages: Messages): HTMLElement {
  const field = document.createElement('label');
  field.className = 'pc-parameter-field';
  const caption = document.createElement('span');
  caption.textContent = `${parameter.name} · ${parameter.type}${parameter.optional
    ? ` · ${getMessage(messages, 'parameterOptionalLabel')}` : ''}`;
  const input = document.createElement(parameter.type === 'string' ? 'textarea' : 'input');
  input.dataset.param = String(index);
  input.placeholder = parameter.defaultValue || parameter.type;
  input.required = !parameter.optional;
  field.append(caption, input);
  return field;
}

function serialize(value: string, parameter: ParameterMetadata): string {
  if (!value.trim() && parameter.optional) return parameter.defaultValue || "''";
  if (parameter.type === 'number') {
    if (!Number.isFinite(Number(value))) throw new Error('Expected number');
    return value;
  }
  if (parameter.type === 'boolean') {
    if (!['true', 'false'].includes(value.trim())) throw new Error('Expected boolean');
    return value.trim();
  }
  if (parameter.type.endsWith('[]')) {
    return `[${value.split(',').map((item) => quote(item.trim())).join(', ')}]`;
  }
  if (parameter.type === 'object' || parameter.type === 'JSON') {
    const parsed: unknown = JSON.parse(value);
    return JSON.stringify(parsed);
  }
  return quote(value);
}

function quote(value: string): string {
  return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")
    .replace(/\r?\n/g, '\\n')}'`;
}

function createButton(
  text: string,
  type: 'button' | 'submit',
  action?: () => void
): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = type;
  button.textContent = text;
  if (action) button.addEventListener('click', action);
  return button;
}
