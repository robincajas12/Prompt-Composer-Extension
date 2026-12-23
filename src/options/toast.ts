export class Toast {
  private timeoutId: number | undefined;
  constructor(private element: HTMLElement) {}

  show(message: string): void {
    this.element.textContent = message;
    this.element.classList.add('show');
    if (this.timeoutId) window.clearTimeout(this.timeoutId);
    this.timeoutId = window.setTimeout(
      () => this.element.classList.remove('show'),
      2600
    );
  }
}
