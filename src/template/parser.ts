export function splitTopLevel(value: string, separator = ','): string[] {
  const parts: string[] = [];
  let start = 0;
  let quote: '"' | "'" | null = null;
  let escaped = false;
  let depth = 0;
  for (let i = 0; i < value.length; i++) {
    const char = value[i];
    if (escaped) { escaped = false; continue; }
    if (char === '\\' && quote) { escaped = true; continue; }
    if (quote) { if (char === quote) quote = null; continue; }
    if (char === '"' || char === "'") quote = char;
    else if (char === '[' || char === '{' || char === '(') depth++;
    else if (char === ']' || char === '}' || char === ')') depth--;
    else if (char === separator && depth === 0) {
      parts.push(value.slice(start, i).trim());
      start = i + 1;
    }
  }
  if (quote || depth !== 0) throw new Error('Invalid argument syntax');
  const finalPart = value.slice(start).trim();
  if (finalPart) parts.push(finalPart);
  return parts;
}

function parseString(trimmed: string): string {
  const quote = trimmed[0];
  let output = '';
  for (let i = 1; i < trimmed.length - 1; i++) {
    if (trimmed[i] === '\\' && i + 1 < trimmed.length - 1) {
      const next = trimmed[++i];
      output += next === 'n' ? '\n' : next === 'r' ? '\r' : next === 't' ? '\t' : next;
    } else {
      output += trimmed[i];
    }
  }
  return quote ? output : trimmed;
}

function parseValue(trimmed: string): unknown {
  if (!trimmed) return '';
  if (trimmed[0] === '"' || trimmed[0] === "'") {
    if (trimmed.length < 2 || trimmed[trimmed.length - 1] !== trimmed[0]) throw new Error('Unterminated string');
    return parseString(trimmed);
  }
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    const inner = trimmed.slice(1, -1).trim();
    return inner ? splitTopLevel(inner).map(parseValue) : [];
  }
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    const inner = trimmed.slice(1, -1).trim();
    const object: Record<string, unknown> = {};
    if (!inner) return object;
    splitTopLevel(inner).forEach((entry) => {
      const colon = entry.indexOf(':');
      if (colon > 0) object[String(parseValue(entry.slice(0, colon).trim()))] =
        parseValue(entry.slice(colon + 1).trim());
    });
    return object;
  }
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (trimmed === 'null') return null;
  if (/^-?(?:\d+|\d*\.\d+)$/.test(trimmed)) return Number(trimmed);
  return trimmed;
}

export function parseTemplateArguments(params: string): unknown[] {
  const trimmed = params.trim();
  return trimmed ? splitTopLevel(trimmed).map(parseValue) : [];
}
