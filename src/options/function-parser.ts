import { CustomFunctionParam } from '../shared/types';

export function parseParameterList(value: string): CustomFunctionParam[] {
  if (!value.trim()) return [];
  return value.split(',').map((part) => {
    const colonIndex = part.indexOf(':');
    const name = (colonIndex >= 0 ? part.slice(0, colonIndex) : part).trim();
    const type = (colonIndex >= 0 ? part.slice(colonIndex + 1) : 'string').trim() || 'string';
    return { name, type };
  }).filter((param) => /^[A-Za-z][A-Za-z0-9_]*$/.test(param.name));
}

export function formatParameterList(parameters: CustomFunctionParam[]): string {
  return parameters.map((param) => `${param.name}:${param.type}`).join(', ');
}

export function isValidFunctionName(name: string): boolean {
  return /^[A-Za-z][A-Za-z0-9_]*$/.test(name);
}
