export interface TemplateCall {
  full: string;
  name: string;
  params: string;
}

export function findTemplateCalls(text: string): TemplateCall[] {
  const calls: TemplateCall[] = [];
  for (let i = 0; i < text.length - 2; i++) {
    if (text[i] !== '$' || text[i + 1] !== '$') continue;
    const parsed = parseCall(text, i);
    if (!parsed) continue;
    calls.push(parsed.call);
    i = parsed.end;
  }
  return calls;
}

function parseCall(text: string, start: number): { call: TemplateCall; end: number } | null {
  let cursor = start + 2;
  while (text[cursor] === ' ') cursor++;
  const nameStart = cursor;
  while (/[a-zA-Z0-9_]/.test(text[cursor] || '')) cursor++;
  if (cursor === nameStart) return null;
  const nameEnd = cursor;
  while (text[cursor] === ' ') cursor++;
  if (text[cursor] !== '(') return null;
  const open = cursor++;
  let quote: '"' | "'" | null = null;
  let escaped = false;
  let depth = 1;
  for (; cursor < text.length; cursor++) {
    const char = text[cursor];
    if (escaped) { escaped = false; continue; }
    if (char === '\\' && quote) { escaped = true; continue; }
    if (quote) { if (char === quote) quote = null; continue; }
    if (char === '"' || char === "'") quote = char;
    else if ('([{'.includes(char)) depth++;
    else if (char === ')') {
      depth--;
      if (depth === 0) break;
    } else if (char === ']' || char === '}') depth = Math.max(0, depth - 1);
  }
  if (cursor >= text.length) return null;
  return {
    call: {
      full: text.slice(start, cursor + 1),
      name: text.slice(nameStart, nameEnd),
      params: text.slice(open + 1, cursor),
    },
    end: cursor,
  };
}
