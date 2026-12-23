import { FunctionMetadata } from './types';

export const builtInMetadata: FunctionMetadata[] = [
  { name: 'asSummarization', description: 'Instructs the model to summarize the input text.', parameters: [{ name: 'format', type: 'string', optional: true, defaultValue: "'a concise paragraph'" }] },
  { name: 'asTranslation', description: 'Instructs the model to translate the input text.', parameters: [{ name: 'language', type: 'string' }] },
  { name: 'asCorrection', description: 'Instructs the model to correct the grammar and style of the text.', parameters: [] },
  { name: 'generateList', description: 'Generates a list from provided items.', parameters: [{ name: 'items', type: 'string[]' }, { name: 'format', type: 'string', optional: true, defaultValue: "'bullet points'" }] },
  { name: 'rephrase', description: 'Rephrases a given text in a specified style.', parameters: [{ name: 'text', type: 'string' }, { name: 'style', type: 'string', optional: true, defaultValue: "'more formal'" }] },
  { name: 'withConstraint', description: 'Creates a prompt fragment that adds a constraint or rule.', parameters: [{ name: 'constraint', type: 'string' }] },
  { name: 'withOutputFormat', description: 'Creates a prompt fragment that specifies the output format.', parameters: [{ name: 'format', type: 'string' }] },
  { name: 'withRole', description: "Creates a prompt fragment that defines the model's role or persona.", parameters: [{ name: 'role', type: 'string' }] },
  { name: 'withTask', description: 'Creates a prompt fragment that defines the main task.', parameters: [{ name: 'taskDescription', type: 'string' }] },
  { name: 'withTopic', description: 'Specifies the central topic of the content to be generated.', parameters: [{ name: 'topic', type: 'string' }] },
  { name: 'withTone', description: 'Specifies the desired tone for the response.', parameters: [{ name: 'tone', type: 'string' }] },
  { name: 'withLength', description: 'Specifies the desired length for the response.', parameters: [{ name: 'length', type: 'string' }] },
  { name: 'getDate', description: 'Returns the current date in a readable format.', parameters: [] },
  { name: 'getTime', description: 'Returns the current time in a readable format.', parameters: [] },
];
