import { getCustomFunctions } from './shared/storage';
import { builtInFunctions } from './template/builtins';
import { builtInMetadata } from './template/metadata';
import { processCustomFunction } from './template/custom';
import { parseTemplateArguments } from './template/parser';
import { FunctionMetadata } from './template/types';

export type { FunctionMetadata } from './template/types';

export async function getAvailableFunctions(): Promise<FunctionMetadata[]> {
  const customFunctions = await getCustomFunctions();
  const customMetadata = Object.values(customFunctions).map((custom) => ({
    name: custom.name,
    description: custom.description || 'Custom function',
    parameters: custom.parameters.map((param) => ({ name: param.name, type: param.type })),
  }));
  return [...builtInMetadata, ...customMetadata];
}

export async function processTemplate(name: string, params: string): Promise<string> {
  const builtIn = builtInFunctions[name];
  if (builtIn) {
    try {
      return builtIn(...parseTemplateArguments(params));
    } catch (error) {
      console.error(`[Prompt Composer] Invalid function ${name}:`, error);
      return '';
    }
  }
  try {
    return (await processCustomFunction(name, params)) || '';
  } catch (error) {
    console.error(`[Prompt Composer] Invalid custom function ${name}:`, error);
    return '';
  }
}
