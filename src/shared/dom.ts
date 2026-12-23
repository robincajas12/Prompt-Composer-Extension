export function escapeHtml(value: string): string {
  const element = document.createElement('span');
  element.textContent = value;
  return element.innerHTML;
}

export function getElement<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing required element: #${id}`);
  return element as T;
}

export function debounce<T extends (...args: any[]) => void>(fn: T, waitMs: number): T {
  let timeoutId: number | undefined;
  return ((...args: Parameters<T>) => {
    if (timeoutId !== undefined) window.clearTimeout(timeoutId);
    timeoutId = window.setTimeout(() => fn(...args), waitMs);
  }) as T;
}

/**
 * Writes a new value into a text field in a way that controlled inputs
 * (React, Vue, …) notice. React installs an own 'value' descriptor on the
 * element as a change tracker: writing through it makes the framework believe
 * nothing changed when the input event arrives, so onChange never fires.
 * Going through the prototype setter keeps the tracker stale instead.
 */
export function setControlledInputValue(el: HTMLInputElement | HTMLTextAreaElement, value: string): void {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const ownDesc = Object.getOwnPropertyDescriptor(el, 'value');
  const protoDesc = Object.getOwnPropertyDescriptor(proto, 'value');
  if (ownDesc?.set && protoDesc?.set && ownDesc.set !== protoDesc.set) {
    protoDesc.set.call(el, value);
  } else {
    el.value = value;
  }
}
