import { CustomFunctionMap } from '../shared/types';
import { getCustomFunctions } from '../shared/storage';
import { parseTemplateArguments } from './parser';

export async function processCustomFunction(name: string, params: string): Promise<string | null> {
  const functions = await getCustomFunctions();
  const custom = functions[name];
  if (!custom) return null;
  const args = parseTemplateArguments(params);
  let body = custom.body;
  custom.parameters.forEach((param, index) => {
    const value = args[index];
    // Function replacer: a string replacement would interpret `$&`, `$1`,
    // etc. inside the user's value as special patterns.
    body = body.replace(
      new RegExp(`\\{${param.name}\\}`, 'g'),
      () => (value == null ? '' : String(value))
    );
  });
  return body;
}
