import { Point } from './types';

export class DomBox {
  readonly element: HTMLDivElement;

  constructor(id: string) {
    const existing = document.getElementById(id);
    this.element = existing instanceof HTMLDivElement
      ? existing
      : document.createElement('div');
    this.element.id = id;
    if (!existing) document.body.appendChild(this.element);
  }

  showAt(point: Point): void {
    this.element.style.left = `${point.x}px`;
    this.element.style.top = `${point.y}px`;
    this.element.style.display = 'block';
    this.clampToViewport();
  }

  hide(): void {
    this.element.style.display = 'none';
    this.element.innerHTML = '';
  }

  clampToViewport(): void {
    const rect = this.element.getBoundingClientRect();
    const margin = 8;
    const left = parseInt(this.element.style.left || '0', 10);
    const top = parseInt(this.element.style.top || '0', 10);
    const maxLeft = window.innerWidth - rect.width - margin;
    const maxTop = window.innerHeight - rect.height - margin;
    this.element.style.left = `${Math.max(margin, Math.min(left, maxLeft))}px`;
    this.element.style.top = `${Math.max(margin, Math.min(top, maxTop))}px`;
  }

  contains(node: Node): boolean {
    return this.element.contains(node);
  }
}
