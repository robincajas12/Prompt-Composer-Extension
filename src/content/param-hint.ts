import { getAvailableFunctions, FunctionMetadata } from '../template-engine';
import { escapeHtml } from '../shared/dom';
import { DomBox } from './dom-box';
import { Point, TextTarget } from './types';

export class ParamHintManager {
  readonly box = new DomBox('pcv2-param-hint');

  async open(target: TextTarget, name: string, args: string, point: Point): Promise<void> {
    const metadata = await getAvailableFunctions();
    const meta = metadata.find((item) => item.name === name);
    if (!meta) {
      this.hide();
      return;
    }
    this.render(meta, args);
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
      this.showBesideField(target);
    } else {
      this.box.showAt({ x: point.x + 24, y: point.y - 42 });
    }
  }

  private showBesideField(target: HTMLInputElement | HTMLTextAreaElement): void {
    const field = target.getBoundingClientRect();
    const gap = 8;
    this.box.showAt({ x: field.left, y: field.bottom + gap });
    const hint = this.box.element.getBoundingClientRect();
    if (hint.bottom > window.innerHeight - gap) {
      this.box.element.style.top = `${Math.max(gap, field.top - hint.height - gap)}px`;
    }
  }

  render(meta: FunctionMetadata, args: string): void {
    const activeIndex = this.getActiveArgument(args);
    let signature = `<b style="color:#fff;">$$${escapeHtml(meta.name)}</b>(`;
    signature += meta.parameters.map((param, index) => {
      const active = index === activeIndex ? '#f8ca73' : '#e5c07b';
      let text = `<span style="color:${active};">${escapeHtml(param.name)}</span>: `;
      text += `<span style="color:#71c7d4;">${escapeHtml(param.type)}</span>`;
      return param.optional ? `[${text}]` : text;
    }).join(', ');
    signature += ')';
    const description = meta.description
      ? `<br><span style="color:#aab3c2;">${escapeHtml(meta.description)}</span>`
      : '';
    this.box.element.innerHTML = signature + description;
  }

  private getActiveArgument(args: string): number {
    let quote: '"' | "'" | null = null;
    let depth = 0;
    let index = 0;
    for (let i = 0; i < args.length; i++) {
      const char = args[i];
      if (quote) { if (char === quote) quote = null; continue; }
      if (char === '"' || char === "'") quote = char;
      else if ('[{('.includes(char)) depth++;
      else if (']} )'.includes(char) && char !== ' ') depth = Math.max(0, depth - 1);
      else if (char === ',' && depth === 0) index++;
    }
    return index;
  }

  hide(): void {
    this.box.hide();
  }
}
